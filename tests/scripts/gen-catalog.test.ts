import { describe, it, expect, beforeEach, afterEach } from 'vitest'
import { mkdirSync, mkdtempSync, readFileSync, rmSync, writeFileSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import {
  parseToolSource,
  collectTools,
  assertAllRegistered,
  findOptInRegistrations,
  buildCatalog,
  renderCatalogHtml,
  injectCatalog,
  generate,
} from '../../scripts/gen-catalog.mjs'

function toolSource(config: string, registerFn = 'registerDemoTool'): string {
  return `
import { z } from 'zod'

export function ${registerFn}(server: McpServer, cli: ObsidianCliService): void {
  server.registerTool(
    'obsidian_demo',
    {
${config}
    },
    (params) => demoHandler(params, cli),
  )
}
`
}

describe('parseToolSource', () => {
  it('reads name, title and description from a single-quoted registration', () => {
    const source = toolSource(`
      title: 'Demo Tool',
      description: 'Does a demo',
      inputSchema: { vault: z.string().optional() },
    `)

    expect(parseToolSource(source, 'demo.tool.ts')).toEqual({
      name: 'obsidian_demo',
      title: 'Demo Tool',
      description: 'Does a demo',
      registerFn: 'registerDemoTool',
    })
  })

  it('reads double-quoted values', () => {
    const source = toolSource(`
      title: "Append to Daily Note",
      description: "Append content to today's daily note",
    `)

    const tool = parseToolSource(source, 'demo.tool.ts')

    expect(tool.title).toBe('Append to Daily Note')
    expect(tool.description).toBe("Append content to today's daily note")
  })

  it('unescapes escaped quotes', () => {
    const source = toolSource(`
      title: 'Daily Path',
      description: 'Get the path where today\\'s daily note would be created.',
    `)

    expect(parseToolSource(source, 'demo.tool.ts').description).toBe(
      "Get the path where today's daily note would be created.",
    )
  })

  it('reads a description written on the line after its key', () => {
    const source = toolSource(`
      title: 'Demo',
      description:
        'Spread over two lines',
    `)

    expect(parseToolSource(source, 'demo.tool.ts').description).toBe('Spread over two lines')
  })

  it.each([
    [
      'before',
      `
      inputSchema: { title: 'Nested title', description: 'Nested description' },
      title: 'Real Title',
      description: 'Real description',
    `,
    ],
    [
      'after',
      `
      title: 'Real Title',
      description: 'Real description',
      inputSchema: { title: 'Nested title', description: 'Nested description' },
    `,
    ],
  ])(
    'ignores title and description keys nested in a config written %s the real ones',
    (_, config) => {
      const tool = parseToolSource(toolSource(config), 'demo.tool.ts')

      expect(tool.title).toBe('Real Title')
      expect(tool.description).toBe('Real description')
    },
  )

  it('keeps braces and quotes inside strings from confusing the scan', () => {
    const source = toolSource(`
      title: 'Braces } and { in a title',
      description: "Says \\"hi\\" and uses a ) paren",
      inputSchema: { vault: z.string() },
    `)

    const tool = parseToolSource(source, 'demo.tool.ts')

    expect(tool.title).toBe('Braces } and { in a title')
    expect(tool.description).toBe('Says "hi" and uses a ) paren')
  })

  it('joins a description written as several string literals added together', () => {
    const source = toolSource(`
      title: 'Demo',
      description:
        'First sentence. ' +
        "Second one. " +
        \`Third.\`,
      inputSchema: { vault: z.string() },
    `)

    expect(parseToolSource(source, 'demo.tool.ts').description).toBe('First sentence. Second one. Third.')
  })

  it('fails loudly when a concatenation mixes a literal with a variable', () => {
    const source = toolSource(`
      title: 'Demo',
      description: 'Starts here ' + SUFFIX,
    `)

    expect(() => parseToolSource(source, 'demo.tool.ts')).toThrow(/description/)
  })

  it('fails loudly when the description is not a plain string literal', () => {
    const source = toolSource(`
      title: 'Demo',
      description: DESCRIPTION,
    `)

    expect(() => parseToolSource(source, 'src/tools/x/demo.tool.ts')).toThrow(
      /src\/tools\/x\/demo\.tool\.ts.*description/,
    )
  })

  it('fails loudly when the description is a template literal with interpolation', () => {
    const source = toolSource(`
      title: 'Demo',
      description: \`Uses \${thing}\`,
    `)

    expect(() => parseToolSource(source, 'demo.tool.ts')).toThrow(/description/)
  })

  it('fails loudly when the title is missing', () => {
    const source = toolSource(`
      description: 'No title here',
    `)

    expect(() => parseToolSource(source, 'demo.tool.ts')).toThrow(/title/)
  })

  it('fails loudly when the file registers no tool', () => {
    expect(() => parseToolSource('export const x = 1', 'demo.tool.ts')).toThrow(
      /demo\.tool\.ts.*registerTool/,
    )
  })

  it('fails loudly when the file registers several tools', () => {
    const one = toolSource(`title: 'A', description: 'A tool',`)

    expect(() => parseToolSource(one + one, 'demo.tool.ts')).toThrow(/one tool per file/)
  })
})

describe('collectTools', () => {
  let srcDir: string

  beforeEach(() => {
    srcDir = mkdtempSync(join(tmpdir(), 'gen-catalog-'))
  })

  afterEach(() => {
    rmSync(srcDir, { recursive: true, force: true })
  })

  function writeTool(relativePath: string, name: string, registerFn: string): void {
    const file = join(srcDir, 'tools', relativePath)
    mkdirSync(join(file, '..'), { recursive: true })
    writeFileSync(
      file,
      toolSource(`title: 'T ${name}', description: 'D ${name}',`, registerFn).replace(
        'obsidian_demo',
        name,
      ),
    )
  }

  it('reads every *.tool.ts recursively and derives the category from the folder', () => {
    writeTool('notes/read-note.tool.ts', 'obsidian_read_note', 'registerReadNoteTool')
    writeTool('links/list-orphans.tool.ts', 'obsidian_list_orphans', 'registerListOrphansTool')
    writeFileSync(join(srcDir, 'tools', 'notes', 'helper.ts'), 'export const ignored = true')

    const tools = collectTools(srcDir)

    expect(tools.map((t) => [t.category, t.name])).toEqual([
      ['links', 'obsidian_list_orphans'],
      ['notes', 'obsidian_read_note'],
    ])
  })

  it('returns tools sorted by name so the output is deterministic', () => {
    writeTool('notes/b.tool.ts', 'obsidian_b', 'registerBTool')
    writeTool('notes/a.tool.ts', 'obsidian_a', 'registerATool')

    expect(collectTools(srcDir).map((t) => t.name)).toEqual(['obsidian_a', 'obsidian_b'])
  })

  it('rejects two tools registered under the same name', () => {
    writeTool('notes/a.tool.ts', 'obsidian_same', 'registerATool')
    writeTool('links/b.tool.ts', 'obsidian_same', 'registerBTool')

    expect(() => collectTools(srcDir)).toThrow(/obsidian_same.*twice|duplicate/i)
  })
})

describe('assertAllRegistered', () => {
  const tools = [
    { name: 'obsidian_a', registerFn: 'registerATool', file: 'a.tool.ts' },
    { name: 'obsidian_b', registerFn: 'registerBTool', file: 'b.tool.ts' },
  ]

  it('passes when server.ts calls every register function', () => {
    const server = 'registerATool(server, cli)\n  registerBTool(server, cli)'

    expect(() => assertAllRegistered(tools, server)).not.toThrow()
  })

  it('names the tool that exists in src/tools but is never registered', () => {
    const server = `import { registerBTool } from './b.tool.js'\nregisterATool(server, cli)`

    expect(() => assertAllRegistered(tools, server)).toThrow(/obsidian_b/)
  })
})

describe('opt-in tool groups', () => {
  const server = `
const OPT_IN_TOOL_GROUPS = [
  { envVar: 'OBSIDIAN_ENABLE_DEV_TOOLS', register: registerDevTools },
]
registerATool(server, cli)
`
  let srcDir: string

  beforeEach(() => {
    srcDir = mkdtempSync(join(tmpdir(), 'gen-catalog-optin-'))
    mkdirSync(join(srcDir, 'tools', 'dev'), { recursive: true })
    writeFileSync(
      join(srcDir, 'tools', 'dev', 'register-dev-tools.ts'),
      `export function registerDevTools(server: McpServer, cli: Cli): void {
  registerDevXTool(server, cli)
  registerDevYTool(server, cli)
}
`,
    )
  })

  afterEach(() => {
    rmSync(srcDir, { recursive: true, force: true })
  })

  it('maps each tool register function of a group to the env var that enables it', () => {
    expect(findOptInRegistrations(srcDir, server)).toEqual({
      registerDevXTool: 'OBSIDIAN_ENABLE_DEV_TOOLS',
      registerDevYTool: 'OBSIDIAN_ENABLE_DEV_TOOLS',
    })
  })

  it('returns nothing when server.ts declares no opt-in group', () => {
    expect(findOptInRegistrations(srcDir, 'registerATool(server, cli)')).toEqual({})
  })

  it('fails loudly when a group register function cannot be found in src/', () => {
    const missing = server.replace('registerDevTools', 'registerGhostTools')

    expect(() => findOptInRegistrations(srcDir, missing)).toThrow(/registerGhostTools/)
  })

  it('accepts a tool that only an opt-in group registers', () => {
    const tools = [{ name: 'obsidian_x', registerFn: 'registerDevXTool', file: 'x.tool.ts' }]

    expect(() => assertAllRegistered(tools, 'registerATool(server, cli)')).toThrow(/obsidian_x/)
    expect(() =>
      assertAllRegistered(tools, 'registerATool(server, cli)', { registerDevXTool: 'OBSIDIAN_ENABLE_DEV_TOOLS' }),
    ).not.toThrow()
  })
})

describe('buildCatalog', () => {
  const tools = [
    { name: 'obsidian_read_note', title: 'Read Note', description: 'Read', category: 'notes' },
    {
      name: 'obsidian_set_property',
      title: 'Set Property',
      description: 'Set',
      category: 'properties',
    },
    {
      name: 'obsidian_list_orphans',
      title: 'List Orphans',
      description: 'Orphans',
      category: 'links',
    },
    {
      name: 'obsidian_create_note',
      title: 'Create Note',
      description: 'Create',
      category: 'notes',
    },
  ]

  it('counts the tools', () => {
    expect(buildCatalog(tools).count).toBe(4)
  })

  it('groups by category with a human label and a per-category count', () => {
    const catalog = buildCatalog(tools)

    expect(catalog.categories.map((c) => [c.id, c.label, c.count])).toEqual([
      ['notes', 'Notes', 2],
      ['properties', 'Frontmatter', 1],
      ['links', 'Links', 1],
    ])
  })

  it('exposes only name, title and description for each tool', () => {
    const notes = buildCatalog(tools).categories[0]

    expect(notes.tools[0]).toEqual({
      name: 'obsidian_create_note',
      title: 'Create Note',
      description: 'Create',
    })
  })

  it('counts opt-in tools apart from the default ones', () => {
    const catalog = buildCatalog([
      ...tools,
      { name: 'obsidian_dev_x', title: 'Dev X', description: 'x', category: 'dev', optIn: 'OBSIDIAN_ENABLE_DEV_TOOLS' },
    ])

    expect(catalog.count).toBe(4)
    expect(catalog.optInCount).toBe(1)
  })

  it('flags a category and its tools as opt-in with the env var that enables them', () => {
    const catalog = buildCatalog([
      { name: 'obsidian_dev_x', title: 'Dev X', description: 'x', category: 'dev', optIn: 'OBSIDIAN_ENABLE_DEV_TOOLS' },
    ])

    expect(catalog.categories[0]).toMatchObject({
      id: 'dev',
      optIn: 'OBSIDIAN_ENABLE_DEV_TOOLS',
      tools: [{ name: 'obsidian_dev_x', optIn: 'OBSIDIAN_ENABLE_DEV_TOOLS' }],
    })
  })

  it('lists opt-in categories after the default ones, even when their folder name sorts first', () => {
    const catalog = buildCatalog([
      { name: 'obsidian_dev_x', title: 'Dev X', description: 'x', category: 'dev', optIn: 'FLAG' },
      { name: 'obsidian_web_x', title: 'Web X', description: 'x', category: 'web' },
    ])

    expect(catalog.categories.map((c: { id: string }) => c.id)).toEqual(['web', 'dev'])
  })

  it('does not flag a category that has default tools next to opt-in ones', () => {
    const catalog = buildCatalog([
      { name: 'obsidian_a', title: 'A', description: 'a', category: 'notes' },
      { name: 'obsidian_b', title: 'B', description: 'b', category: 'notes', optIn: 'FLAG' },
    ])

    expect(catalog.categories[0].optIn).toBeUndefined()
    expect(catalog.categories[0].tools.map((t: { optIn?: string }) => t.optIn)).toEqual([undefined, 'FLAG'])
  })

  it('falls back to a capitalised folder name for an unknown category', () => {
    const catalog = buildCatalog([
      { name: 'obsidian_x', title: 'X', description: 'x', category: 'gizmos' },
    ])

    expect(catalog.categories[0].label).toBe('Gizmos')
  })
})

describe('renderCatalogHtml', () => {
  const catalog = buildCatalog([
    {
      name: 'obsidian_read_note',
      title: 'Read <Note>',
      description: 'Read a note & "return" it',
      category: 'notes',
    },
  ])

  it('renders the tool name, title and description', () => {
    const html = renderCatalogHtml(catalog)

    expect(html).toContain('<code>obsidian_read_note</code>')
    expect(html).toContain('Read &lt;Note&gt;')
    expect(html).toContain('Read a note &amp; &quot;return&quot; it')
  })

  it('never lets a description inject markup', () => {
    expect(renderCatalogHtml(catalog)).not.toContain('<Note>')
  })

  it('says in the nav and in the section which env var turns an opt-in category on', () => {
    const html = renderCatalogHtml(
      buildCatalog([{ name: 'obsidian_dev_x', title: 'Dev X', description: 'x', category: 'dev', optIn: 'OBSIDIAN_ENABLE_DEV_TOOLS' }]),
    )

    expect(html).toContain('<span class="badge">opt-in</span>')
    expect(html).toContain('Off by default. Set <code>OBSIDIAN_ENABLE_DEV_TOOLS=1</code> to register these tools.')
  })

  it('shows no opt-in wording for default tools', () => {
    expect(renderCatalogHtml(catalog)).not.toContain('opt-in')
  })

  it('renders one anchored section per category', () => {
    expect(renderCatalogHtml(catalog)).toContain('id="tools-notes"')
  })
})

describe('injectCatalog', () => {
  const page = [
    '<p>All <!--count-->0<!--/count--> tools</p>',
    '<!-- catalog:start -->',
    'stale',
    '<!-- catalog:end -->',
    '<p>again <!--count-->0<!--/count--></p>',
  ].join('\n')

  it('replaces the opt-in count when the page has that marker', () => {
    const result = injectCatalog('<!--optin-count-->0<!--/optin-count--><!-- catalog:start --><!-- catalog:end -->', 'x', 9, 4)

    expect(result).toContain('<!--optin-count-->4<!--/optin-count-->')
  })

  it('replaces the block between the markers and every count', () => {
    const result = injectCatalog(page, '<ul>fresh</ul>', 78)

    expect(result).toContain('<!-- catalog:start -->\n<ul>fresh</ul>\n<!-- catalog:end -->')
    expect(result).not.toContain('stale')
    expect(result.match(/<!--count-->78<!--\/count-->/g)).toHaveLength(2)
  })

  it('is idempotent', () => {
    const once = injectCatalog(page, '<ul>fresh</ul>', 78)

    expect(injectCatalog(once, '<ul>fresh</ul>', 78)).toBe(once)
  })

  it('fails loudly when the markers are missing', () => {
    expect(() => injectCatalog('<p>nothing</p>', 'x', 1)).toThrow(/catalog:start/)
  })
})

describe('generate', () => {
  let root: string

  beforeEach(() => {
    root = mkdtempSync(join(tmpdir(), 'gen-catalog-root-'))
    mkdirSync(join(root, 'src', 'tools', 'notes'), { recursive: true })
    mkdirSync(join(root, 'docs'), { recursive: true })
    writeFileSync(
      join(root, 'src', 'tools', 'notes', 'read-note.tool.ts'),
      toolSource(`title: 'Read Note', description: 'Read a note',`, 'registerReadNoteTool').replace(
        'obsidian_demo',
        'obsidian_read_note',
      ),
    )
    writeFileSync(join(root, 'src', 'server.ts'), 'registerReadNoteTool(server, cli)')
    writeFileSync(
      join(root, 'docs', 'index.html'),
      '<!--count-->0<!--/count--><!-- catalog:start --><!-- catalog:end -->',
    )
  })

  afterEach(() => {
    rmSync(root, { recursive: true, force: true })
  })

  it('writes docs/tools.json with the count and the grouped tools', () => {
    generate({ root })

    const json = JSON.parse(readFileSync(join(root, 'docs', 'tools.json'), 'utf8'))

    expect(json.count).toBe(1)
    expect(json.categories[0]).toMatchObject({
      id: 'notes',
      label: 'Notes',
      tools: [{ name: 'obsidian_read_note', title: 'Read Note', description: 'Read a note' }],
    })
  })

  it('injects the catalog and the count into docs/index.html', () => {
    generate({ root })

    const html = readFileSync(join(root, 'docs', 'index.html'), 'utf8')

    expect(html).toContain('<!--count-->1<!--/count-->')
    expect(html).toContain('<code>obsidian_read_note</code>')
  })

  it('does not touch the disk in dry mode and returns the expected files', () => {
    const files = generate({ root, write: false })

    expect(files['docs/tools.json']).toContain('obsidian_read_note')
    expect(files['docs/index.html']).toContain('<!--count-->1<!--/count-->')
    expect(readFileSync(join(root, 'docs', 'index.html'), 'utf8')).toContain('<!--count-->0')
  })

  it('counts a tool registered by an opt-in group as opt-in, not as a default tool', () => {
    mkdirSync(join(root, 'src', 'tools', 'dev'), { recursive: true })
    writeFileSync(
      join(root, 'src', 'tools', 'dev', 'dev-x.tool.ts'),
      toolSource(`title: 'Dev X', description: 'Dev',`, 'registerDevXTool').replace('obsidian_demo', 'obsidian_dev_x'),
    )
    writeFileSync(
      join(root, 'src', 'tools', 'dev', 'register-dev-tools.ts'),
      'export function registerDevTools(server: McpServer, cli: Cli): void {\n  registerDevXTool(server, cli)\n}\n',
    )
    writeFileSync(
      join(root, 'src', 'server.ts'),
      "const G = [{ envVar: 'OBSIDIAN_ENABLE_DEV_TOOLS', register: registerDevTools }]\nregisterReadNoteTool(server, cli)",
    )
    writeFileSync(
      join(root, 'docs', 'index.html'),
      '<!--count-->0<!--/count--><!--optin-count-->0<!--/optin-count--><!-- catalog:start --><!-- catalog:end -->',
    )

    const files = generate({ root, write: false })
    const json = JSON.parse(files['docs/tools.json'])

    expect(json.count).toBe(1)
    expect(json.optInCount).toBe(1)
    expect(files['docs/index.html']).toContain('<!--count-->1<!--/count-->')
    expect(files['docs/index.html']).toContain('<!--optin-count-->1<!--/optin-count-->')
  })

  it('refuses to generate when a tool file is not registered in server.ts', () => {
    writeFileSync(join(root, 'src', 'server.ts'), '// nothing registered')

    expect(() => generate({ root })).toThrow(/obsidian_read_note/)
  })
})
