import { vi, describe, it, expect, beforeEach } from 'vitest'
import type { ObsidianCliService } from '../../../src/services/obsidian-cli.service.js'
import { devCssHandler, registerDevCssTool } from '../../../src/tools/dev/dev-css.tool.js'
import { callRegisteredTool } from '../../helpers/call-registered-tool.js'

const makeCli = () => ({ run: vi.fn() }) as unknown as ObsidianCliService

describe('devCssHandler', () => {
  let cli: ObsidianCliService

  beforeEach(() => {
    cli = makeCli()
  })

  it('calls CLI dev:css with selector, prop and vault', async () => {
    vi.mocked(cli.run).mockResolvedValueOnce('')

    await devCssHandler({ selector: '.markdown-preview-view', prop: 'font-size', vault: 'MyVault' }, cli)

    expect(cli.run).toHaveBeenCalledWith('dev:css', { selector: '.markdown-preview-view', prop: 'font-size', vault: 'MyVault' })
  })

  it('returns the CLI output as text content', async () => {
    vi.mocked(cli.run).mockResolvedValueOnce('font-size: 16px  app.css:42')

    const result = await devCssHandler({ selector: 'body', prop: undefined, vault: undefined }, cli)

    expect(result).toEqual({ content: [{ type: 'text', text: 'font-size: 16px  app.css:42' }] })
  })

  it('returns a confirmation text when no rule matches', async () => {
    vi.mocked(cli.run).mockResolvedValueOnce('')

    const result = await devCssHandler({ selector: '.missing', prop: undefined, vault: undefined }, cli)

    expect(result).toEqual({ content: [{ type: 'text', text: 'No matching CSS rule.' }] })
  })

  it('returns isError:true when the CLI prints an Error line', async () => {
    vi.mocked(cli.run).mockResolvedValueOnce('Error: Missing required parameter: selector=<css>')

    const result = await devCssHandler({ selector: '', prop: undefined, vault: undefined }, cli)

    expect(result).toEqual({ isError: true, content: [{ type: 'text', text: 'Error: Missing required parameter: selector=<css>' }] })
  })

  it('returns isError:true when the CLI cannot be spawned', async () => {
    vi.mocked(cli.run).mockRejectedValueOnce(new Error('spawn obsidian ENOENT'))

    const result = await devCssHandler({ selector: 'body', prop: undefined, vault: undefined }, cli)

    expect(result).toEqual({ isError: true, content: [{ type: 'text', text: 'spawn obsidian ENOENT' }] })
  })
})

describe('registerDevCssTool', () => {
  it('registers tool with name obsidian_dev_css', () => {
    const server = { registerTool: vi.fn() }
    registerDevCssTool(server as never, makeCli())
    expect(server.registerTool).toHaveBeenCalledWith('obsidian_dev_css', expect.objectContaining({ title: 'Dev CSS Inspect' }), expect.any(Function))
  })

  it.each(['', '   '])('rejects an empty or blank selector (%j)', async (value) => {
    await expect(callRegisteredTool(registerDevCssTool, { selector: value })).rejects.toThrow()
  })
})
