import { vi, describe, it, expect, beforeEach } from 'vitest'
import type { ObsidianCliService } from '../../../src/services/obsidian-cli.service.js'
import { historyOpenHandler, registerHistoryOpenTool } from '../../../src/tools/history/history-open.tool.js'

const makeCli = () => ({ run: vi.fn() }) as unknown as ObsidianCliService

describe('historyOpenHandler', () => {
  let cli: ObsidianCliService

  beforeEach(() => {
    cli = makeCli()
  })

  it('calls CLI history:open with its options and the vault', async () => {
    vi.mocked(cli.run).mockResolvedValueOnce('')

    await historyOpenHandler({ file: 'Recipe', path: 'food/recipe.md', vault: 'MyVault' }, cli)

    expect(cli.run).toHaveBeenCalledWith('history:open', { file: 'Recipe', path: 'food/recipe.md', vault: 'MyVault' })
  })

  it('returns the CLI output as text content', async () => {
    vi.mocked(cli.run).mockResolvedValueOnce('Opened')

    const result = await historyOpenHandler({ file: undefined, path: undefined, vault: undefined }, cli)

    expect(result).toEqual({ content: [{ type: 'text', text: 'Opened' }] })
  })

  it('returns a confirmation text when the CLI prints nothing', async () => {
    vi.mocked(cli.run).mockResolvedValueOnce('')

    const result = await historyOpenHandler({ file: undefined, path: undefined, vault: undefined }, cli)

    expect(result).toEqual({ content: [{ type: 'text', text: 'File recovery opened.' }] })
  })

  it('returns isError:true when the CLI prints an Error line', async () => {
    vi.mocked(cli.run).mockResolvedValueOnce('Error: Command "history:open" not found')

    const result = await historyOpenHandler({ file: undefined, path: undefined, vault: undefined }, cli)

    expect(result).toEqual({ isError: true, content: [{ type: 'text', text: 'Error: Command "history:open" not found' }] })
  })

  it('returns isError:true when the CLI cannot be spawned', async () => {
    vi.mocked(cli.run).mockRejectedValueOnce(new Error('spawn obsidian ENOENT'))

    const result = await historyOpenHandler({ file: undefined, path: undefined, vault: undefined }, cli)

    expect(result).toEqual({ isError: true, content: [{ type: 'text', text: 'spawn obsidian ENOENT' }] })
  })
})

describe('registerHistoryOpenTool', () => {
  it('registers tool with name obsidian_history_open', () => {
    const server = { registerTool: vi.fn() }
    registerHistoryOpenTool(server as never, makeCli())
    expect(server.registerTool).toHaveBeenCalledWith('obsidian_history_open', expect.objectContaining({ title: 'History Open' }), expect.any(Function))
  })
})
