import { vi, describe, it, expect, beforeEach } from 'vitest'
import type { ObsidianCliService } from '../../../src/services/obsidian-cli.service.js'
import { syncOpenHandler, registerSyncOpenTool } from '../../../src/tools/sync/sync-open.tool.js'

const makeCli = () => ({ run: vi.fn() }) as unknown as ObsidianCliService

describe('syncOpenHandler', () => {
  let cli: ObsidianCliService

  beforeEach(() => {
    cli = makeCli()
  })

  it('calls CLI sync:open with its options and the vault', async () => {
    vi.mocked(cli.run).mockResolvedValueOnce('')

    await syncOpenHandler({ file: 'Recipe', path: 'food/recipe.md', vault: 'MyVault' }, cli)

    expect(cli.run).toHaveBeenCalledWith('sync:open', { file: 'Recipe', path: 'food/recipe.md', vault: 'MyVault' })
  })

  it('returns the CLI output as text content', async () => {
    vi.mocked(cli.run).mockResolvedValueOnce('Opened')

    const result = await syncOpenHandler({ file: undefined, path: undefined, vault: undefined }, cli)

    expect(result).toEqual({ content: [{ type: 'text', text: 'Opened' }] })
  })

  it('returns a confirmation text when the CLI prints nothing', async () => {
    vi.mocked(cli.run).mockResolvedValueOnce('')

    const result = await syncOpenHandler({ file: undefined, path: undefined, vault: undefined }, cli)

    expect(result).toEqual({ content: [{ type: 'text', text: 'Sync history opened.' }] })
  })

  it('returns isError:true when the CLI prints an Error line', async () => {
    vi.mocked(cli.run).mockResolvedValueOnce('Error: Command "sync:open" not found')

    const result = await syncOpenHandler({ file: undefined, path: undefined, vault: undefined }, cli)

    expect(result).toEqual({ isError: true, content: [{ type: 'text', text: 'Error: Command "sync:open" not found' }] })
  })

  it('returns isError:true when the CLI cannot be spawned', async () => {
    vi.mocked(cli.run).mockRejectedValueOnce(new Error('spawn obsidian ENOENT'))

    const result = await syncOpenHandler({ file: undefined, path: undefined, vault: undefined }, cli)

    expect(result).toEqual({ isError: true, content: [{ type: 'text', text: 'spawn obsidian ENOENT' }] })
  })
})

describe('registerSyncOpenTool', () => {
  it('registers tool with name obsidian_sync_open', () => {
    const server = { registerTool: vi.fn() }
    registerSyncOpenTool(server as never, makeCli())
    expect(server.registerTool).toHaveBeenCalledWith('obsidian_sync_open', expect.objectContaining({ title: 'Sync Open' }), expect.any(Function))
  })
})
