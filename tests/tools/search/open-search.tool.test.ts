import { vi, describe, it, expect, beforeEach } from 'vitest'
import type { ObsidianCliService } from '../../../src/services/obsidian-cli.service.js'
import { openSearchHandler, registerOpenSearchTool } from '../../../src/tools/search/open-search.tool.js'

const makeCli = () => ({ run: vi.fn() }) as unknown as ObsidianCliService

describe('openSearchHandler', () => {
  let cli: ObsidianCliService

  beforeEach(() => {
    cli = makeCli()
  })

  it('calls CLI search:open with its options and the vault', async () => {
    vi.mocked(cli.run).mockResolvedValueOnce('')

    await openSearchHandler({ query: 'todo', vault: 'MyVault' }, cli)

    expect(cli.run).toHaveBeenCalledWith('search:open', { query: 'todo', vault: 'MyVault' })
  })

  it('returns the CLI output as text content', async () => {
    vi.mocked(cli.run).mockResolvedValueOnce('Opened')

    const result = await openSearchHandler({ query: undefined, vault: undefined }, cli)

    expect(result).toEqual({ content: [{ type: 'text', text: 'Opened' }] })
  })

  it('returns a confirmation text when the CLI prints nothing', async () => {
    vi.mocked(cli.run).mockResolvedValueOnce('')

    const result = await openSearchHandler({ query: undefined, vault: undefined }, cli)

    expect(result).toEqual({ content: [{ type: 'text', text: 'Search view opened.' }] })
  })

  it('returns isError:true when the CLI prints an Error line', async () => {
    vi.mocked(cli.run).mockResolvedValueOnce('Error: Command "search:open" not found')

    const result = await openSearchHandler({ query: undefined, vault: undefined }, cli)

    expect(result).toEqual({ isError: true, content: [{ type: 'text', text: 'Error: Command "search:open" not found' }] })
  })

  it('returns isError:true when the CLI cannot be spawned', async () => {
    vi.mocked(cli.run).mockRejectedValueOnce(new Error('spawn obsidian ENOENT'))

    const result = await openSearchHandler({ query: undefined, vault: undefined }, cli)

    expect(result).toEqual({ isError: true, content: [{ type: 'text', text: 'spawn obsidian ENOENT' }] })
  })
})

describe('registerOpenSearchTool', () => {
  it('registers tool with name obsidian_open_search', () => {
    const server = { registerTool: vi.fn() }
    registerOpenSearchTool(server as never, makeCli())
    expect(server.registerTool).toHaveBeenCalledWith('obsidian_open_search', expect.objectContaining({ title: 'Open Search' }), expect.any(Function))
  })
})
