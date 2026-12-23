import { vi, describe, it, expect, beforeEach } from 'vitest'
import type { ObsidianCliService } from '../../../src/services/obsidian-cli.service.js'
import { openDailyHandler, registerOpenDailyTool } from '../../../src/tools/workspace/open-daily.tool.js'
import { callRegisteredTool } from '../../helpers/call-registered-tool.js'

const makeCli = () => ({ run: vi.fn() }) as unknown as ObsidianCliService

describe('openDailyHandler', () => {
  let cli: ObsidianCliService

  beforeEach(() => {
    cli = makeCli()
  })

  it('calls CLI daily with paneType and vault', async () => {
    vi.mocked(cli.run).mockResolvedValueOnce('')

    await openDailyHandler({ paneType: 'split', vault: 'MyVault' }, cli)

    expect(cli.run).toHaveBeenCalledWith('daily', { paneType: 'split', vault: 'MyVault' })
  })

  it('returns the CLI output as text content', async () => {
    vi.mocked(cli.run).mockResolvedValueOnce('Opened: Daily/2026-12-23.md')

    const result = await openDailyHandler({ paneType: undefined, vault: undefined }, cli)

    expect(result).toEqual({ content: [{ type: 'text', text: 'Opened: Daily/2026-12-23.md' }] })
  })

  it('returns a confirmation text when the CLI prints nothing', async () => {
    vi.mocked(cli.run).mockResolvedValueOnce('')

    const result = await openDailyHandler({ paneType: undefined, vault: undefined }, cli)

    expect(result).toEqual({ content: [{ type: 'text', text: 'Daily note opened.' }] })
  })

  it('returns isError:true when the CLI prints an Error line', async () => {
    vi.mocked(cli.run).mockResolvedValueOnce('Error: Daily notes plugin is disabled')

    const result = await openDailyHandler({ paneType: undefined, vault: undefined }, cli)

    expect(result).toEqual({ isError: true, content: [{ type: 'text', text: 'Error: Daily notes plugin is disabled' }] })
  })

  it('returns isError:true when the CLI cannot be spawned', async () => {
    vi.mocked(cli.run).mockRejectedValueOnce(new Error('spawn obsidian ENOENT'))

    const result = await openDailyHandler({ paneType: undefined, vault: undefined }, cli)

    expect(result).toEqual({ isError: true, content: [{ type: 'text', text: 'spawn obsidian ENOENT' }] })
  })
})

describe('registerOpenDailyTool', () => {
  it('registers tool with name obsidian_open_daily', () => {
    const server = { registerTool: vi.fn() }
    registerOpenDailyTool(server as never, makeCli())
    expect(server.registerTool).toHaveBeenCalledWith('obsidian_open_daily', expect.objectContaining({ title: 'Open Daily Note' }), expect.any(Function))
  })

  it.each(['tab', 'split', 'window'])('accepts paneType %s', (paneType) => {
    const server = { registerTool: vi.fn() }
    registerOpenDailyTool(server as never, makeCli())
    const { inputSchema } = server.registerTool.mock.calls[0][1]
    expect(inputSchema.paneType.safeParse(paneType).success).toBe(true)
  })

  it('rejects an unknown paneType and accepts none', () => {
    const server = { registerTool: vi.fn() }
    registerOpenDailyTool(server as never, makeCli())
    const { inputSchema } = server.registerTool.mock.calls[0][1]
    expect(inputSchema.paneType.safeParse('popup').success).toBe(false)
    expect(inputSchema.paneType.safeParse(undefined).success).toBe(true)
  })

  it('sends paneType to the CLI when set', async () => {
    const cli = await callRegisteredTool(registerOpenDailyTool, { paneType: 'window' })

    expect(cli.run).toHaveBeenCalledWith('daily', { paneType: 'window' })
  })
})
