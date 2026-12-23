import { vi, describe, it, expect, beforeEach } from 'vitest'
import type { ObsidianCliService } from '../../../src/services/obsidian-cli.service.js'
import { openTabHandler, registerOpenTabTool } from '../../../src/tools/workspace/open-tab.tool.js'

const makeCli = () => ({ run: vi.fn() }) as unknown as ObsidianCliService

describe('openTabHandler', () => {
  let cli: ObsidianCliService

  beforeEach(() => {
    cli = makeCli()
  })

  it('calls CLI tab:open with its options and the vault', async () => {
    vi.mocked(cli.run).mockResolvedValueOnce('')

    await openTabHandler({ group: 'g1', file: 'note.md', view: 'graph', vault: 'MyVault' }, cli)

    expect(cli.run).toHaveBeenCalledWith('tab:open', { group: 'g1', file: 'note.md', view: 'graph', vault: 'MyVault' })
  })

  it('returns the CLI output as text content', async () => {
    vi.mocked(cli.run).mockResolvedValueOnce('Opened')

    const result = await openTabHandler({ group: undefined, file: undefined, view: undefined, vault: undefined }, cli)

    expect(result).toEqual({ content: [{ type: 'text', text: 'Opened' }] })
  })

  it('returns a confirmation text when the CLI prints nothing', async () => {
    vi.mocked(cli.run).mockResolvedValueOnce('')

    const result = await openTabHandler({ group: undefined, file: undefined, view: undefined, vault: undefined }, cli)

    expect(result).toEqual({ content: [{ type: 'text', text: 'Tab opened.' }] })
  })

  it('returns isError:true when the CLI prints an Error line', async () => {
    vi.mocked(cli.run).mockResolvedValueOnce('Error: Command "tab:open" not found')

    const result = await openTabHandler({ group: undefined, file: undefined, view: undefined, vault: undefined }, cli)

    expect(result).toEqual({ isError: true, content: [{ type: 'text', text: 'Error: Command "tab:open" not found' }] })
  })

  it('returns isError:true when the CLI cannot be spawned', async () => {
    vi.mocked(cli.run).mockRejectedValueOnce(new Error('spawn obsidian ENOENT'))

    const result = await openTabHandler({ group: undefined, file: undefined, view: undefined, vault: undefined }, cli)

    expect(result).toEqual({ isError: true, content: [{ type: 'text', text: 'spawn obsidian ENOENT' }] })
  })
})

describe('registerOpenTabTool', () => {
  it('registers tool with name obsidian_open_tab', () => {
    const server = { registerTool: vi.fn() }
    registerOpenTabTool(server as never, makeCli())
    expect(server.registerTool).toHaveBeenCalledWith('obsidian_open_tab', expect.objectContaining({ title: 'Open Tab' }), expect.any(Function))
  })
})
