import { vi, describe, it, expect, beforeEach } from 'vitest'
import type { ObsidianCliService } from '../../../src/services/obsidian-cli.service.js'
import { devDomHandler, registerDevDomTool } from '../../../src/tools/dev/dev-dom.tool.js'
import { callRegisteredTool } from '../../helpers/call-registered-tool.js'

const makeCli = () => ({ run: vi.fn() }) as unknown as ObsidianCliService

const noOptions = {
  total: undefined,
  text: undefined,
  inner: undefined,
  all: undefined,
  attr: undefined,
  css: undefined,
  vault: undefined,
}

describe('devDomHandler', () => {
  let cli: ObsidianCliService

  beforeEach(() => {
    cli = makeCli()
  })

  it('calls CLI dev:dom with selector, attr, css and vault', async () => {
    vi.mocked(cli.run).mockResolvedValueOnce('')

    await devDomHandler({ ...noOptions, selector: '.workspace-leaf', attr: 'class', css: 'color', vault: 'MyVault' }, cli)

    expect(cli.run).toHaveBeenCalledWith('dev:dom', { ...noOptions, selector: '.workspace-leaf', attr: 'class', css: 'color', vault: 'MyVault' })
  })

  it.each(['total', 'text', 'inner', 'all'] as const)('sends %s as a bare flag', async (flag) => {
    vi.mocked(cli.run).mockResolvedValueOnce('')

    await devDomHandler({ ...noOptions, selector: 'body', [flag]: true }, cli)

    expect(cli.run).toHaveBeenCalledWith('dev:dom', expect.objectContaining({ [flag]: true }))
  })

  it('returns the CLI output as text content', async () => {
    vi.mocked(cli.run).mockResolvedValueOnce('<div class="app-container"></div>')

    const result = await devDomHandler({ ...noOptions, selector: '.app-container' }, cli)

    expect(result).toEqual({ content: [{ type: 'text', text: '<div class="app-container"></div>' }] })
  })

  it('returns a confirmation text when nothing matches', async () => {
    vi.mocked(cli.run).mockResolvedValueOnce('')

    const result = await devDomHandler({ ...noOptions, selector: '.missing' }, cli)

    expect(result).toEqual({ content: [{ type: 'text', text: 'No matching element.' }] })
  })

  it('returns isError:true when the CLI prints an Error line', async () => {
    vi.mocked(cli.run).mockResolvedValueOnce('Error: Missing required parameter: selector=<css>')

    const result = await devDomHandler({ ...noOptions, selector: '' }, cli)

    expect(result).toEqual({ isError: true, content: [{ type: 'text', text: 'Error: Missing required parameter: selector=<css>' }] })
  })

  it('returns isError:true when the CLI cannot be spawned', async () => {
    vi.mocked(cli.run).mockRejectedValueOnce(new Error('spawn obsidian ENOENT'))

    const result = await devDomHandler({ ...noOptions, selector: 'body' }, cli)

    expect(result).toEqual({ isError: true, content: [{ type: 'text', text: 'spawn obsidian ENOENT' }] })
  })
})

describe('registerDevDomTool', () => {
  it('registers tool with name obsidian_dev_dom', () => {
    const server = { registerTool: vi.fn() }
    registerDevDomTool(server as never, makeCli())
    expect(server.registerTool).toHaveBeenCalledWith('obsidian_dev_dom', expect.objectContaining({ title: 'Dev DOM Query' }), expect.any(Function))
  })

  it.each(['', '   '])('rejects an empty or blank selector (%j)', async (value) => {
    await expect(callRegisteredTool(registerDevDomTool, { selector: value })).rejects.toThrow()
  })
})
