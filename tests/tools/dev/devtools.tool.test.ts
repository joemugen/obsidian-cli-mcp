import { vi, describe, it, expect, beforeEach } from 'vitest'
import type { ObsidianCliService } from '../../../src/services/obsidian-cli.service.js'
import { devtoolsHandler, registerDevtoolsTool } from '../../../src/tools/dev/devtools.tool.js'

const makeCli = () => ({ run: vi.fn() }) as unknown as ObsidianCliService

describe('devtoolsHandler', () => {
  let cli: ObsidianCliService

  beforeEach(() => {
    cli = makeCli()
  })

  it('calls CLI devtools with the vault', async () => {
    vi.mocked(cli.run).mockResolvedValueOnce('')

    await devtoolsHandler({ vault: 'MyVault' }, cli)

    expect(cli.run).toHaveBeenCalledWith('devtools', { vault: 'MyVault' })
  })

  it('returns the CLI output as text content', async () => {
    vi.mocked(cli.run).mockResolvedValueOnce('Dev tools opened')

    const result = await devtoolsHandler({ vault: undefined }, cli)

    expect(result).toEqual({ content: [{ type: 'text', text: 'Dev tools opened' }] })
  })

  it('returns a confirmation text when the CLI prints nothing', async () => {
    vi.mocked(cli.run).mockResolvedValueOnce('')

    const result = await devtoolsHandler({ vault: undefined }, cli)

    expect(result).toEqual({ content: [{ type: 'text', text: 'Dev tools toggled.' }] })
  })

  it('returns isError:true when the CLI prints an Error line', async () => {
    vi.mocked(cli.run).mockResolvedValueOnce('Error: no window')

    const result = await devtoolsHandler({ vault: undefined }, cli)

    expect(result).toEqual({ isError: true, content: [{ type: 'text', text: 'Error: no window' }] })
  })

  it('returns isError:true when the CLI cannot be spawned', async () => {
    vi.mocked(cli.run).mockRejectedValueOnce(new Error('spawn obsidian ENOENT'))

    const result = await devtoolsHandler({ vault: undefined }, cli)

    expect(result).toEqual({ isError: true, content: [{ type: 'text', text: 'spawn obsidian ENOENT' }] })
  })
})

describe('registerDevtoolsTool', () => {
  it('registers tool with name obsidian_devtools', () => {
    const server = { registerTool: vi.fn() }
    registerDevtoolsTool(server as never, makeCli())
    expect(server.registerTool).toHaveBeenCalledWith('obsidian_devtools', expect.objectContaining({ title: 'Toggle Dev Tools' }), expect.any(Function))
  })
})
