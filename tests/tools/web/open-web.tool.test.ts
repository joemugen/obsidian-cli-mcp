import { vi, describe, it, expect, beforeEach } from 'vitest'
import type { ObsidianCliService } from '../../../src/services/obsidian-cli.service.js'
import { openWebHandler, registerOpenWebTool } from '../../../src/tools/web/open-web.tool.js'

const makeCli = () => ({ run: vi.fn() }) as unknown as ObsidianCliService

describe('openWebHandler', () => {
  let cli: ObsidianCliService

  beforeEach(() => { cli = makeCli() })

  it('calls CLI web command with the url', async () => {
    vi.mocked(cli.run).mockResolvedValueOnce('')

    await openWebHandler({ url: 'https://obsidian.md', vault: 'MyVault' }, cli)

    expect(cli.run).toHaveBeenCalledWith('web', { url: 'https://obsidian.md', vault: 'MyVault' })
  })

  it('returns the CLI output as text content', async () => {
    vi.mocked(cli.run).mockResolvedValueOnce('Opened: https://obsidian.md')

    const result = await openWebHandler({ url: 'https://obsidian.md', vault: undefined }, cli)

    expect(result).toEqual({ content: [{ type: 'text', text: 'Opened: https://obsidian.md' }] })
  })

  it('returns a confirmation text when the CLI prints nothing', async () => {
    vi.mocked(cli.run).mockResolvedValueOnce('')

    const result = await openWebHandler({ url: 'https://obsidian.md', vault: undefined }, cli)

    expect(result).toEqual({ content: [{ type: 'text', text: 'Web page opened.' }] })
  })

  it('returns isError:true when the Web viewer core plugin is disabled', async () => {
    vi.mocked(cli.run).mockResolvedValueOnce('Error: Command "web" not found.')

    const result = await openWebHandler({ url: 'https://obsidian.md', vault: undefined }, cli)

    expect(result).toEqual({ isError: true, content: [{ type: 'text', text: 'Error: Command "web" not found.' }] })
  })

  it('returns isError:true when CLI throws', async () => {
    vi.mocked(cli.run).mockRejectedValueOnce(new Error('CLI error'))

    const result = await openWebHandler({ url: 'https://obsidian.md', vault: undefined }, cli)

    expect(result).toEqual({ isError: true, content: [{ type: 'text', text: 'CLI error' }] })
  })
})

describe('registerOpenWebTool', () => {
  const register = () => {
    const server = { registerTool: vi.fn() }
    registerOpenWebTool(server as never, makeCli())
    return server
  }

  it('registers tool with name obsidian_open_web', () => {
    expect(register().registerTool).toHaveBeenCalledWith('obsidian_open_web', expect.objectContaining({ title: 'Open Web Page' }), expect.any(Function))
  })

  it('mentions the required core plugin in the description', () => {
    expect(register().registerTool.mock.calls[0][1].description).toContain('Web viewer core plugin')
  })

  it('requires the url', () => {
    const { inputSchema } = register().registerTool.mock.calls[0][1]
    expect(inputSchema.url.safeParse(undefined).success).toBe(false)
    expect(inputSchema.url.safeParse('https://obsidian.md').success).toBe(true)
  })

  it('rejects an empty url', () => {
    const { inputSchema } = register().registerTool.mock.calls[0][1]
    expect(inputSchema.url.safeParse('').success).toBe(false)
  })
})
