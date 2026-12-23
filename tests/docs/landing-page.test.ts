import { describe, it, expect, vi } from 'vitest'
import { existsSync, readdirSync, readFileSync } from 'node:fs'
import { dirname, join, resolve } from 'node:path'
import { fileURLToPath } from 'node:url'
import { McpServer } from '@modelcontextprotocol/sdk/server/mcp.js'
import { generate } from '../../scripts/gen-catalog.mjs'
import { createServer } from '../../src/server.js'

const registeredToolNames = (env: NodeJS.ProcessEnv = {}): string[] => {
  const registerTool = vi.spyOn(McpServer.prototype, 'registerTool').mockImplementation(() => undefined as never)
  createServer(env)
  const names = registerTool.mock.calls.map(([name]) => name)
  registerTool.mockRestore()
  return names
}

const root = resolve(dirname(fileURLToPath(import.meta.url)), '..', '..')
const docs = join(root, 'docs')
const read = (path: string) => readFileSync(join(root, path), 'utf8')

const page = read('docs/index.html')
const css = read('docs/assets/site.css')
const script = read('docs/assets/copy.js')

const attributeValues = (html: string, attribute: string): string[] =>
  [...html.matchAll(new RegExp(`\\s${attribute}="([^"]*)"`, 'g'))].map((m) => m[1])

describe('landing page: generated catalog', () => {
  it('has docs/tools.json and docs/index.html in sync with src/tools', () => {
    const expected = generate({ root, write: false })

    expect(read('docs/tools.json')).toBe(expected['docs/tools.json'])
    expect(page).toBe(expected['docs/index.html'])
  })

  it('shows as many tools as the server registers by default, and as many opt-in tools as the flag adds', () => {
    const byDefault = registeredToolNames()
    const withFlag = registeredToolNames({ OBSIDIAN_ENABLE_DEV_TOOLS: '1' })
    const shown = (marker: string) =>
      [...page.matchAll(new RegExp(`<!--${marker}-->(\\d+)<!--/${marker}-->`, 'g'))].map((m) => Number(m[1]))
    const catalog = JSON.parse(read('docs/tools.json'))

    expect(shown('count').length).toBeGreaterThan(0)
    expect(new Set(shown('count'))).toEqual(new Set([byDefault.length]))
    expect(new Set(shown('optin-count'))).toEqual(new Set([withFlag.length - byDefault.length]))
    expect(catalog.count).toBe(byDefault.length)
    expect(catalog.optInCount).toBe(withFlag.length - byDefault.length)
  })

  it('marks as opt-in exactly the tools that only the flag registers', () => {
    const byDefault = registeredToolNames()
    const flagOnly = registeredToolNames({ OBSIDIAN_ENABLE_DEV_TOOLS: '1' }).filter((name) => !byDefault.includes(name))
    const catalog = JSON.parse(read('docs/tools.json'))
    const marked = catalog.categories.flatMap((c: { tools: { name: string; optIn?: string }[] }) =>
      c.tools.filter((t) => t.optIn).map((t) => t.name),
    )

    expect(flagOnly.length).toBeGreaterThan(0)
    expect([...marked].sort()).toEqual([...flagOnly].sort())
    expect(page).toContain('OBSIDIAN_ENABLE_DEV_TOOLS=1')
  })

  it('lists every tool once', () => {
    const listed = [...page.matchAll(/<dt><code>(obsidian_\w+)<\/code>/g)].map((m) => m[1])
    const catalog = JSON.parse(read('docs/tools.json'))

    expect(listed).toHaveLength(catalog.count + catalog.optInCount)
    expect(new Set(listed).size).toBe(listed.length)
  })
})

describe('landing page: no external request', () => {
  it('loads no stylesheet, script, image, frame, font or form target from another origin', () => {
    const loaded = [
      ...attributeValues(page.replace(/<a\s[^>]*>/g, ''), 'src'),
      ...attributeValues(page.replace(/<a\s[^>]*>/g, ''), 'href'),
      ...attributeValues(page, 'action'),
    ]

    expect(loaded.filter((url) => /^(?:[a-z][a-z0-9+.-]*:)?\/\//i.test(url))).toEqual([])
  })

  it('uses no remote URL, import or font in the stylesheet or the script', () => {
    expect(css).not.toMatch(/@import|@font-face|url\(\s*['"]?(?:https?:)?\/\//i)
    expect(script).not.toMatch(/https?:\/\/|fetch\(|XMLHttpRequest|WebSocket|sendBeacon/)
  })

  it('declares a content security policy that blocks everything but its own files', () => {
    const csp = page.match(/Content-Security-Policy" content="([^"]*)"/)?.[1] ?? ''

    expect(csp).toContain("default-src 'none'")
    expect(csp).not.toMatch(/https?:|\*|unsafe-/)
  })

  it('only links out to the repository, npm and Obsidian', () => {
    const anchors = [...page.matchAll(/<a\s[^>]*href="(https?:\/\/[^"]+)"/g)].map(
      (m) => new URL(m[1]),
    )
    const allowed = [
      'github.com/joemugen/obsidian-cli-mcp',
      'www.npmjs.com/package/@joemugen/obsidian-cli-mcp',
      'obsidian.md',
    ]

    const unexpected = anchors.filter(
      (url) =>
        !allowed.some((prefix) =>
          `${url.host}${url.pathname}`.replace(/\/$/, '').startsWith(prefix),
        ),
    )

    expect(unexpected.map(String)).toEqual([])
  })
})

describe('landing page: links and structure', () => {
  const ids = attributeValues(page, 'id')

  it('has unique ids', () => {
    expect(new Set(ids).size).toBe(ids.length)
  })

  it('points every in-page link at an existing id', () => {
    const fragments = attributeValues(page, 'href')
      .filter((href) => href.startsWith('#'))
      .map((href) => href.slice(1))

    expect(fragments.filter((fragment) => !ids.includes(fragment))).toEqual([])
  })

  it('points every relative link and asset at an existing file', () => {
    const relative = [...attributeValues(page, 'href'), ...attributeValues(page, 'src')].filter(
      (url) => !url.startsWith('#') && !/^[a-z][a-z0-9+.-]*:/i.test(url),
    )

    expect(relative.length).toBeGreaterThan(0)
    expect(relative.filter((url) => !existsSync(join(docs, url.split('#')[0])))).toEqual([])
  })

  it('wires every copy button to an existing code block', () => {
    const targets = attributeValues(page, 'data-copy-target')

    expect(targets.length).toBeGreaterThan(0)
    expect(targets.filter((target) => !ids.includes(target))).toEqual([])
  })

  it('has one h1, a main landmark and a language', () => {
    expect(page.match(/<h1[\s>]/g)).toHaveLength(1)
    expect(page).toContain('<main id="main">')
    expect(page).toContain('<html lang="en">')
  })

  it('exposes the repository setup blocks as valid JSON mentioning the package', () => {
    const blocks = [...page.matchAll(/<code id="cfg-[\w-]+">([\s\S]*?)<\/code>/g)].map((m) => m[1])

    expect(blocks).toHaveLength(5)
    for (const block of blocks) {
      expect(() => JSON.parse(block)).not.toThrow()
      expect(block).toContain('@joemugen/obsidian-cli-mcp')
    }
  })
})

describe('landing page: content guardrails', () => {
  it('links the licence documents that exist in the repository', () => {
    for (const file of ['LICENSE', 'NOTICE', 'CODE_OF_CONDUCT.md']) {
      expect(existsSync(join(root, file))).toBe(true)
      expect(page).toContain(`/blob/master/${file}`)
    }
    expect(read('README.md')).toContain('### Commercial licensing')
    expect(page).toContain('obsidian-cli-mcp#commercial-licensing')
  })

  it('states that the project is not affiliated with Obsidian', () => {
    expect(page).toContain('Not affiliated with or endorsed by Obsidian.')
  })

  it('shows the one-line install command', () => {
    expect(page).toContain('<code id="install-cmd">npx -y @joemugen/obsidian-cli-mcp</code>')
  })

  it('sends nobody to install paths that do not exist (Homebrew tap, obsidian-cli repo, ~/.claude/mcp.json)', () => {
    for (const text of [page, read('README.md'), read('CONTRIBUTING.md')]) {
      expect(text).not.toMatch(/brew\b|homebrew|obsidianmd\/obsidian-cli|\.claude\/mcp\.json/i)
    }
  })

  it('states the trade-off: Obsidian running and the CLI installed', () => {
    expect(page).toMatch(/desktop app must be (?:running|open)/)
  })

  it('does not claim features that are not in src/', () => {
    expect(page).not.toMatch(/doctor|toolsets?\b|note_context|obsidian_undo/i)
  })

  describe('demos', () => {
    const articles = [...page.matchAll(/<article class="demo"[\s\S]*?<\/article>/g)].map((m) => m[0])

    it('shows three demos, each a self-hosted video with a poster and no autoplay', () => {
      expect(articles).toHaveLength(3)
      for (const article of articles) {
        const video = article.match(/<video\s[^>]*>/)?.[0] ?? ''

        expect(video).toContain(' controls')
        expect(video).toContain('preload="none"')
        expect(video).toMatch(/\sposter="assets\/demos\/[\w-]+\.png"/)
        expect(video).not.toMatch(/autoplay|\sloop|\ssrc=/)
        expect(article).toMatch(/<source src="assets\/demos\/[\w-]+\.mp4" type="video\/mp4">/)
      }
    })

    it('ships every video and poster it references, and nothing is a placeholder any more', () => {
      const files = [
        ...attributeValues(page, 'poster'),
        ...[...page.matchAll(/<source src="([^"]+)"/g)].map((m) => m[1]),
      ]

      expect(files).toHaveLength(6)
      expect(files.filter((file) => !existsSync(join(docs, file)))).toEqual([])
      expect(page).not.toMatch(/coming soon|on their way/i)
    })

    it('gives each video a text transcript that contains the tools it lists', () => {
      for (const article of articles) {
        const transcript = article.match(/<details class="transcript">[\s\S]*?<pre>([\s\S]*?)<\/pre>/)?.[1] ?? ''
        const listed = [...(article.match(/<p class="uses">[\s\S]*?<\/p>/)?.[0] ?? '').matchAll(/<code>(obsidian_\w+)<\/code>/g)].map((m) => m[1])

        expect(listed.length).toBeGreaterThan(0)
        for (const tool of listed) expect(transcript).toContain(`tool › ${tool}`)
      }
    })

    it('discloses that the demos are scripted, on a fictional vault, in an isolated container', () => {
      expect(page).toMatch(/scripted/i)
      expect(page).toMatch(/not typed by a model|no model/i)
      expect(page).toMatch(/fictional vault/i)
      expect(page).toMatch(/isolated container/i)
    })

    it('lets the content security policy load media from this site only', () => {
      expect(page).toMatch(/Content-Security-Policy" content="[^"]*media-src 'self'/)
    })

    it('keeps the demos about what exists today', () => {
      expect(page).not.toMatch(/<img|<picture|<canvas/i)
    })
  })

  it('tells the truth about the HTTP transport', () => {
    expect(read('src/transports/http.ts')).toContain("host = '127.0.0.1'")
    expect(read('src/index.ts')).toContain("process.env['MCP_HOST']")
    for (const text of [page, read('README.md'), read('.env.example')]) expect(text).toContain('MCP_HOST')
    expect(page).toContain('listens on <code>127.0.0.1</code> by default')
    expect(page).toContain('no authentication')
    expect(page).not.toContain('listens on all network interfaces')
  })

  it('states the CLI versions, the core plugin requirement and the raw option as the code has them', () => {
    const rawTools = (readdirSync(join(root, 'src', 'tools'), { recursive: true }) as string[])
      .filter((file) => file.endsWith('.tool.ts'))
      .filter((file) => read(join('src', 'tools', file)).includes('raw: z'))
      .map((file) => read(join('src', 'tools', file)).match(/registerTool\(\s*'([^']+)'/)?.[1])

    expect(rawTools.length).toBeGreaterThan(0)
    for (const name of rawTools) expect(page).toContain(`<code>${name}</code>`)
    expect(page).toContain('<code>raw: true</code>')
    expect(page).toContain('Obsidian CLI 1.16')
    expect(page).toContain('1.15.1')
    expect(page).toContain('1.16.2')
    expect(page).toContain('core plugin')
    expect(read('README.md')).toContain('1.15.1')
  })

  it('claims no telemetry only while src/ has no network client', () => {
    const sources = (readdirSync(join(root, 'src'), { recursive: true }) as string[])
      .filter((file) => file.endsWith('.ts'))
      .map((file) => read(join('src', file)))
      .join('\n')

    expect(sources).not.toMatch(
      /\bfetch\(|node:https?|node:net\b|node:dgram|node:tls|XMLHttpRequest|WebSocket|axios|undici/,
    )
    expect(page).toContain('No telemetry.')
  })
})
