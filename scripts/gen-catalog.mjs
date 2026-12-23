#!/usr/bin/env node
/* global process, console */
// Generates the tool catalog of the landing page from the source code.
//
//   node scripts/gen-catalog.mjs           write docs/tools.json and refresh docs/index.html
//   node scripts/gen-catalog.mjs --check   exit 1 if those files are out of date (no write)
//
// Reads name, title and description of every `registerTool(...)` call found in
// src/tools/**/*.tool.ts. No dependency, no build step. It refuses to guess: a value that is
// not a plain string literal (or string literals joined with `+`), or a tool file that nothing registers, is an error.
// Tools that only an opt-in group registers (`{ envVar: '…', register: fn }` in server.ts) are listed apart.

import { readFileSync, readdirSync, writeFileSync, existsSync } from 'node:fs'
import { dirname, join, relative, sep } from 'node:path'
import { fileURLToPath, pathToFileURL } from 'node:url'

const CATEGORY_LABELS = {
  notes: 'Notes',
  vault: 'Vault',
  search: 'Search',
  properties: 'Frontmatter',
  tags: 'Tags',
  links: 'Links',
  daily: 'Daily Notes',
  tasks: 'Tasks',
  templates: 'Templates',
  bookmarks: 'Bookmarks',
  plugins: 'Plugins',
  history: 'History',
  sync: 'Sync',
  workspace: 'Workspace',
  commands: 'Commands & Hotkeys',
  themes: 'Themes',
  snippets: 'Snippets',
  bases: 'Bases',
  publish: 'Publish',
  web: 'Web viewer',
  dev: 'Developer',
  lifecycle: 'App lifecycle',
}

const STRING_LITERAL =
  /'((?:[^'\\\n]|\\[\s\S])*)'|"((?:[^"\\\n]|\\[\s\S])*)"|`((?:[^`\\$]|\\[\s\S]|\$(?!\{))*)`/
const REGISTRATION = new RegExp(`registerTool\\(\\s*(?:${STRING_LITERAL.source})\\s*,\\s*\\{`, 'g')

function unescapeLiteral(text) {
  return text.replace(/\\(x[0-9a-fA-F]{2}|u[0-9a-fA-F]{4}|[\s\S])/g, (_, code) => {
    if (code.length > 1) return String.fromCharCode(parseInt(code.slice(1), 16))
    return { n: '\n', t: '\t', r: '\r' }[code] ?? code
  })
}

function literalValue(match) {
  return unescapeLiteral(match[1] ?? match[2] ?? match[3])
}

const LITERAL_CHAIN = new RegExp(
  `^(?:${STRING_LITERAL.source})(?:\\s*\\+\\s*(?:${STRING_LITERAL.source}))*\\s*(?=,|$)`,
)

function joinLiterals(chain) {
  const literals = new RegExp(STRING_LITERAL.source, 'g')
  return [...chain.matchAll(literals)].map(literalValue).join('')
}

function skipQuoted(source, start) {
  const quote = source[start]
  let i = start + 1
  while (i < source.length && source[i] !== quote) i += source[i] === '\\' ? 2 : 1
  return i + 1
}

function skipComment(source, start) {
  if (source.startsWith('//', start)) {
    const end = source.indexOf('\n', start)
    return end === -1 ? source.length : end
  }
  if (source.startsWith('/*', start)) {
    const end = source.indexOf('*/', start + 2)
    return end === -1 ? source.length : end + 2
  }
  return start
}

// Returns the object literal starting at `open` with everything nested one level down (or deeper)
// blanked out, so that only its own `key: value` pairs remain.
function topLevelOfObject(source, open) {
  let flat = ''
  let depth = 0
  let i = open
  while (i < source.length) {
    const char = source[i]
    const afterComment = skipComment(source, i)
    if (afterComment !== i) {
      flat += ' '.repeat(afterComment - i)
      i = afterComment
      continue
    }
    if (char === "'" || char === '"' || char === '`') {
      const end = skipQuoted(source, i)
      flat += depth === 1 ? source.slice(i, end) : ' '.repeat(end - i)
      i = end
      continue
    }
    if ('{[('.includes(char)) {
      depth++
      flat += depth === 1 ? '' : ' '
    } else if ('}])'.includes(char)) {
      depth--
      if (depth === 0) return flat
      flat += ' '
    } else {
      flat += depth === 1 ? char : ' '
    }
    i++
  }
  throw new Error('Unterminated tool configuration object')
}

function readPairs(flat) {
  const pairs = {}
  let rest = flat
  const keyPattern = /^[\s,]*(?:([A-Za-z_$][\w$]*)|'([^']*)'|"([^"]*)")\s*:\s*/
  for (let key = rest.match(keyPattern); key; key = rest.match(keyPattern)) {
    rest = rest.slice(key[0].length)
    const chain = rest.match(LITERAL_CHAIN)
    pairs[key[1] ?? key[2] ?? key[3]] = chain ? joinLiterals(chain[0]) : null
    const next = chain ? chain[0].length : rest.search(/,/)
    rest = next === -1 ? '' : rest.slice(next)
  }
  return pairs
}

export function parseToolSource(source, file) {
  const registrations = [...source.matchAll(REGISTRATION)]
  if (registrations.length === 0) throw new Error(`${file}: no registerTool(...) call found`)
  if (registrations.length > 1) throw new Error(`${file}: expected one tool per file`)

  const [registration] = registrations
  const name = literalValue(registration)
  const open = registration.index + registration[0].length - 1
  const pairs = readPairs(topLevelOfObject(source, open))

  for (const key of ['title', 'description']) {
    if (typeof pairs[key] !== 'string') {
      throw new Error(`${file}: ${key} of ${name} must be a plain string literal`)
    }
  }

  const registerFn = source.match(/export function (register\w+)\(/)?.[1]
  if (!registerFn) throw new Error(`${file}: no exported register function found`)

  return { name, title: pairs.title, description: pairs.description, registerFn }
}

export function collectTools(srcDir) {
  const toolsDir = join(srcDir, 'tools')
  const files = readdirSync(toolsDir, { recursive: true })
    .map((entry) => String(entry))
    .filter((entry) => entry.endsWith('.tool.ts'))
    .sort()

  const tools = files.map((entry) => {
    const file = join(toolsDir, entry)
    const tool = parseToolSource(readFileSync(file, 'utf8'), relative(srcDir, file))
    return { ...tool, category: entry.split(sep)[0], file: relative(srcDir, file) }
  })

  const seen = new Map()
  for (const tool of tools) {
    if (seen.has(tool.name)) {
      throw new Error(`Duplicate tool name "${tool.name}" in ${seen.get(tool.name)} and ${tool.file}`)
    }
    seen.set(tool.name, tool.file)
  }

  return tools.sort((a, b) => a.name.localeCompare(b.name))
}

const OPT_IN_GROUP = /\{\s*envVar:\s*(?:'([^']+)'|"([^"]+)")\s*,\s*register:\s*(\w+)\s*\}/g

function findSourceDefining(srcDir, fn) {
  const definition = new RegExp(`export function ${fn}\\(`)
  const file = readdirSync(srcDir, { recursive: true })
    .map((entry) => join(srcDir, String(entry)))
    .find((path) => path.endsWith('.ts') && definition.test(readFileSync(path, 'utf8')))
  if (!file) throw new Error(`Opt-in group ${fn} is declared in server.ts but no file under src/ defines it`)
  return readFileSync(file, 'utf8')
}

// Maps the register function of every tool that only an opt-in group registers to the env var
// that turns the group on, e.g. { registerDevCdpTool: 'OBSIDIAN_ENABLE_DEV_TOOLS' }.
export function findOptInRegistrations(srcDir, serverSource) {
  const registrations = {}
  for (const [, single, double, group] of serverSource.matchAll(OPT_IN_GROUP)) {
    const source = findSourceDefining(srcDir, group)
    for (const [, toolFn] of source.matchAll(/\b(register\w+)\(\s*server\b/g)) {
      if (toolFn !== group) registrations[toolFn] = single ?? double
    }
  }
  return registrations
}

export function assertAllRegistered(tools, serverSource, optInRegistrations = {}) {
  const missing = tools.filter(
    (tool) =>
      !(tool.registerFn in optInRegistrations) &&
      !new RegExp(`\\b${tool.registerFn}\\(\\s*server\\b`).test(serverSource),
  )
  if (missing.length > 0) {
    const list = missing.map((tool) => `${tool.name} (${tool.file})`).join(', ')
    throw new Error(`Tool files never registered in server.ts: ${list}`)
  }
}

export function buildCatalog(tools) {
  const known = Object.keys(CATEGORY_LABELS)
  const optInOnly = (id) => tools.filter((tool) => tool.category === id).every((tool) => tool.optIn)
  const ids = [...new Set(tools.map((tool) => tool.category))].sort((a, b) => {
    if (optInOnly(a) !== optInOnly(b)) return optInOnly(a) ? 1 : -1
    const [ra, rb] = [known.indexOf(a), known.indexOf(b)]
    if (ra === -1 && rb === -1) return a.localeCompare(b)
    return (ra === -1 ? Infinity : ra) - (rb === -1 ? Infinity : rb)
  })

  const categories = ids.map((id) => {
    const members = tools
      .filter((tool) => tool.category === id)
      .map(({ name, title, description, optIn }) => ({ name, title, description, ...(optIn && { optIn }) }))
      .sort((a, b) => a.name.localeCompare(b.name))
    const optIn = members.every((tool) => tool.optIn) ? members[0].optIn : undefined
    return {
      id,
      label: CATEGORY_LABELS[id] ?? id.charAt(0).toUpperCase() + id.slice(1),
      count: members.length,
      ...(optIn && { optIn }),
      tools: members,
    }
  })

  return {
    source: 'src/tools/**/*.tool.ts',
    count: tools.filter((tool) => !tool.optIn).length,
    optInCount: tools.filter((tool) => tool.optIn).length,
    categories,
  }
}

const escapeHtml = (text) =>
  text.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;')

export function renderCatalogHtml(catalog) {
  const nav = catalog.categories
    .map(
      (c) =>
        `<li><a href="#tools-${escapeHtml(c.id)}">${escapeHtml(c.label)}</a>${c.optIn ? ' <span class="badge">opt-in</span>' : ''} <span class="count">${c.count}</span></li>`,
    )
    .join('\n')

  const sections = catalog.categories.map((c) => {
    const items = c.tools
      .map(
        (t) =>
          `<div class="tool"><dt><code>${escapeHtml(t.name)}</code> <span class="tool-title">${escapeHtml(t.title)}</span>${t.optIn && !c.optIn ? ' <span class="badge">opt-in</span>' : ''}</dt>\n<dd>${escapeHtml(t.description)}</dd></div>`,
      )
      .join('\n')
    return `<section class="tool-group" id="tools-${escapeHtml(c.id)}" aria-labelledby="tools-${escapeHtml(c.id)}-title">
<h3 id="tools-${escapeHtml(c.id)}-title">${escapeHtml(c.label)} <span class="count">${c.count}</span></h3>
${c.optIn ? `<p class="optin-note">Off by default. Set <code>${escapeHtml(c.optIn)}=1</code> to register these tools.</p>\n` : ''}<dl>
${items}
</dl>
</section>`
  })

  return `<nav class="tool-nav" aria-label="Tool categories">\n<ul>\n${nav}\n</ul>\n</nav>\n${sections.join('\n')}`
}

export function injectCatalog(page, catalogHtml, count, optInCount = 0) {
  const block = /<!-- catalog:start -->[\s\S]*?<!-- catalog:end -->/
  if (!block.test(page)) {
    throw new Error('docs/index.html needs <!-- catalog:start --> and <!-- catalog:end --> markers')
  }
  return page
    .replace(block, () => `<!-- catalog:start -->\n${catalogHtml}\n<!-- catalog:end -->`)
    .replace(/<!--count-->[\s\S]*?<!--\/count-->/g, `<!--count-->${count}<!--/count-->`)
    .replace(
      /<!--optin-count-->[\s\S]*?<!--\/optin-count-->/g,
      `<!--optin-count-->${optInCount}<!--/optin-count-->`,
    )
}

export function generate({ root, write = true }) {
  const srcDir = join(root, 'src')
  const serverSource = readFileSync(join(srcDir, 'server.ts'), 'utf8')
  const optIn = findOptInRegistrations(srcDir, serverSource)
  const tools = collectTools(srcDir).map((tool) => (tool.registerFn in optIn ? { ...tool, optIn: optIn[tool.registerFn] } : tool))
  assertAllRegistered(tools, serverSource, optIn)

  const catalog = buildCatalog(tools)
  const pagePath = join(root, 'docs', 'index.html')
  if (!existsSync(pagePath)) throw new Error('docs/index.html not found')

  const files = {
    'docs/tools.json': `${JSON.stringify(catalog, null, 2)}\n`,
    'docs/index.html': injectCatalog(readFileSync(pagePath, 'utf8'), renderCatalogHtml(catalog), catalog.count, catalog.optInCount),
  }

  if (write) for (const [path, content] of Object.entries(files)) writeFileSync(join(root, path), content)
  return files
}

function main() {
  const root = join(dirname(fileURLToPath(import.meta.url)), '..')
  const check = process.argv.includes('--check')
  const files = generate({ root, write: !check })

  if (check) {
    const stale = Object.entries(files).filter(([path, content]) => readFileSync(join(root, path), 'utf8') !== content)
    if (stale.length > 0) {
      console.error(`Out of date: ${stale.map(([path]) => path).join(', ')}. Run: node scripts/gen-catalog.mjs`)
      process.exit(1)
    }
    console.log('Catalog is up to date.')
    return
  }

  const { count } = JSON.parse(files['docs/tools.json'])
  console.log(`Catalog written: ${count} tools -> docs/tools.json, docs/index.html`)
}

if (process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href) main()
