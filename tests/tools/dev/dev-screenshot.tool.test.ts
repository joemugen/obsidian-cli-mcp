import { vi, describe, it, expect, beforeEach } from 'vitest'
import type { ObsidianCliService } from '../../../src/services/obsidian-cli.service.js'
import { devScreenshotHandler, registerDevScreenshotTool } from '../../../src/tools/dev/dev-screenshot.tool.js'

const makeCli = () => ({ run: vi.fn() }) as unknown as ObsidianCliService

describe('devScreenshotHandler', () => {
  let cli: ObsidianCliService

  beforeEach(() => {
    cli = makeCli()
  })

  it('calls CLI dev:screenshot with path and vault', async () => {
    vi.mocked(cli.run).mockResolvedValueOnce('')

    await devScreenshotHandler({ path: 'shot.png', vault: 'MyVault' }, cli)

    expect(cli.run).toHaveBeenCalledWith('dev:screenshot', { path: 'shot.png', vault: 'MyVault' })
  })

  it('returns the CLI output as text content', async () => {
    vi.mocked(cli.run).mockResolvedValueOnce('Saved to shot.png')

    const result = await devScreenshotHandler({ path: 'shot.png', vault: undefined }, cli)

    expect(result).toEqual({ content: [{ type: 'text', text: 'Saved to shot.png' }] })
  })

  it('returns a confirmation text when the CLI prints nothing', async () => {
    vi.mocked(cli.run).mockResolvedValueOnce('')

    const result = await devScreenshotHandler({ path: undefined, vault: undefined }, cli)

    expect(result).toEqual({ content: [{ type: 'text', text: 'Screenshot taken.' }] })
  })

  it('returns isError:true when the CLI prints an Error line', async () => {
    vi.mocked(cli.run).mockResolvedValueOnce('Error: cannot write file')

    const result = await devScreenshotHandler({ path: '/nope/shot.png', vault: undefined }, cli)

    expect(result).toEqual({ isError: true, content: [{ type: 'text', text: 'Error: cannot write file' }] })
  })

  it('returns isError:true when the CLI cannot be spawned', async () => {
    vi.mocked(cli.run).mockRejectedValueOnce(new Error('spawn obsidian ENOENT'))

    const result = await devScreenshotHandler({ path: undefined, vault: undefined }, cli)

    expect(result).toEqual({ isError: true, content: [{ type: 'text', text: 'spawn obsidian ENOENT' }] })
  })
})

describe('registerDevScreenshotTool', () => {
  it('registers tool with name obsidian_dev_screenshot', () => {
    const server = { registerTool: vi.fn() }
    registerDevScreenshotTool(server as never, makeCli())
    expect(server.registerTool).toHaveBeenCalledWith('obsidian_dev_screenshot', expect.objectContaining({ title: 'Dev Screenshot' }), expect.any(Function))
  })

  it('flags the tool as sensitive in its description', () => {
    const server = { registerTool: vi.fn() }
    registerDevScreenshotTool(server as never, makeCli())
    expect(server.registerTool.mock.calls[0][1].description).toMatch(/^SENSITIVE:.*writes.*disk/)
  })
})
