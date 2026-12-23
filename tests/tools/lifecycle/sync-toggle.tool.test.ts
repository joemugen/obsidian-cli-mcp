import { vi, describe, it, expect, beforeEach } from 'vitest'
import type { ObsidianCliService } from '../../../src/services/obsidian-cli.service.js'
import { syncToggleHandler, registerSyncToggleTool } from '../../../src/tools/lifecycle/sync-toggle.tool.js'

const makeCli = () => ({ run: vi.fn() }) as unknown as ObsidianCliService

describe('syncToggleHandler', () => {
  let cli: ObsidianCliService

  beforeEach(() => {
    cli = makeCli()
  })

  it('resumes sync with the bare on flag', async () => {
    vi.mocked(cli.run).mockResolvedValueOnce('')

    await syncToggleHandler({ enabled: true, vault: 'MyVault' }, cli)

    expect(cli.run).toHaveBeenCalledWith('sync', { on: true, vault: 'MyVault' })
  })

  it('pauses sync with the bare off flag', async () => {
    vi.mocked(cli.run).mockResolvedValueOnce('')

    await syncToggleHandler({ enabled: false, vault: undefined }, cli)

    expect(cli.run).toHaveBeenCalledWith('sync', { off: true, vault: undefined })
  })

  it('returns the CLI output as text content', async () => {
    vi.mocked(cli.run).mockResolvedValueOnce('Sync paused')

    const result = await syncToggleHandler({ enabled: false, vault: undefined }, cli)

    expect(result).toEqual({ content: [{ type: 'text', text: 'Sync paused' }] })
  })

  it('returns a confirmation text for each state when the CLI prints nothing', async () => {
    vi.mocked(cli.run).mockResolvedValue('')

    const resumed = await syncToggleHandler({ enabled: true, vault: undefined }, cli)
    const paused = await syncToggleHandler({ enabled: false, vault: undefined }, cli)

    expect(resumed).toEqual({ content: [{ type: 'text', text: 'Sync resumed.' }] })
    expect(paused).toEqual({ content: [{ type: 'text', text: 'Sync paused.' }] })
  })

  it('returns isError:true when the CLI prints an Error line', async () => {
    vi.mocked(cli.run).mockResolvedValueOnce('Error: Sync is not set up')

    const result = await syncToggleHandler({ enabled: true, vault: undefined }, cli)

    expect(result).toEqual({ isError: true, content: [{ type: 'text', text: 'Error: Sync is not set up' }] })
  })

  it('returns isError:true when the CLI cannot be spawned', async () => {
    vi.mocked(cli.run).mockRejectedValueOnce(new Error('spawn obsidian ENOENT'))

    const result = await syncToggleHandler({ enabled: true, vault: undefined }, cli)

    expect(result).toEqual({ isError: true, content: [{ type: 'text', text: 'spawn obsidian ENOENT' }] })
  })
})

describe('registerSyncToggleTool', () => {
  it('registers tool with name obsidian_sync_toggle', () => {
    const server = { registerTool: vi.fn() }
    registerSyncToggleTool(server as never, makeCli())
    expect(server.registerTool).toHaveBeenCalledWith('obsidian_sync_toggle', expect.objectContaining({ title: 'Pause or Resume Sync' }), expect.any(Function))
  })

  it('requires the enabled boolean', () => {
    const server = { registerTool: vi.fn() }
    registerSyncToggleTool(server as never, makeCli())
    const { inputSchema } = server.registerTool.mock.calls[0][1]
    expect(inputSchema.enabled.safeParse(false).success).toBe(true)
    expect(inputSchema.enabled.safeParse(undefined).success).toBe(false)
  })
})
