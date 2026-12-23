import { vi, describe, it, expect, beforeEach } from 'vitest'
import type { ObsidianCliService } from '../../../src/services/obsidian-cli.service.js'
import { prependDailyHandler, registerPrependDailyTool } from '../../../src/tools/daily/prepend-daily.tool.js'
import { callRegisteredTool } from '../../helpers/call-registered-tool.js'

const makeCli = () => ({ run: vi.fn() }) as unknown as ObsidianCliService

describe('prependDailyHandler', () => {
  let cli: ObsidianCliService

  beforeEach(() => { cli = makeCli() })

  it('calls CLI daily:prepend command with content', async () => {
    vi.mocked(cli.run).mockResolvedValueOnce('')
    await prependDailyHandler({ content: 'Top entry', inline: undefined, vault: undefined, raw: undefined, heading: undefined }, cli)
    expect(cli.run).toHaveBeenCalledWith('daily:prepend', { content: 'Top entry', inline: undefined, vault: undefined, raw: undefined })
  })

  it('returns isError:true when CLI throws', async () => {
    vi.mocked(cli.run).mockRejectedValueOnce(new Error('error'))
    const result = await prependDailyHandler({ content: 'text', inline: undefined, vault: undefined, raw: undefined, heading: undefined }, cli)
    expect(result.isError).toBe(true)
  })

  it('passes raw to the CLI so backslashes are kept as typed', async () => {
    vi.mocked(cli.run).mockResolvedValueOnce('')

    await prependDailyHandler({ content: 'C:\\new \\theta', inline: undefined, vault: undefined, raw: true }, cli)

    expect(cli.run).toHaveBeenCalledWith('daily:prepend', expect.objectContaining({ raw: true }))
  })

  it('passes heading to the CLI so content targets that section', async () => {
    vi.mocked(cli.run).mockResolvedValueOnce('')

    await prependDailyHandler({ content: 'Entry', inline: undefined, vault: undefined, raw: undefined, heading: 'Tasks' }, cli)

    expect(cli.run).toHaveBeenCalledWith('daily:prepend', expect.objectContaining({ heading: 'Tasks' }))
  })
})

describe('registerPrependDailyTool', () => {
  it('registers tool with name obsidian_prepend_daily', () => {
    const server = { registerTool: vi.fn() }
    registerPrependDailyTool(server as never, makeCli())
    expect(server.registerTool).toHaveBeenCalledWith('obsidian_prepend_daily', expect.objectContaining({ title: "Prepend to Daily Note" }), expect.any(Function))
  })

  it('exposes an optional raw boolean in the input schema', () => {
    const server = { registerTool: vi.fn() }
    registerPrependDailyTool(server as never, makeCli())
    const { inputSchema } = server.registerTool.mock.calls[0][1]
    expect(inputSchema.raw.safeParse(true).success).toBe(true)
    expect(inputSchema.raw.safeParse(undefined).success).toBe(true)
    expect(inputSchema.raw.safeParse('yes').success).toBe(false)
    expect(inputSchema.raw.description).toContain('1.16')
  })

  it('exposes an optional heading string in the input schema', () => {
    const server = { registerTool: vi.fn() }
    registerPrependDailyTool(server as never, makeCli())
    const { inputSchema } = server.registerTool.mock.calls[0][1]
    expect(inputSchema.heading.safeParse('Tasks').success).toBe(true)
    expect(inputSchema.heading.safeParse(undefined).success).toBe(true)
    expect(inputSchema.heading.safeParse(42).success).toBe(false)
  })
})

describe('obsidian_prepend_daily UI options', () => {
  it('sends open and paneType to the CLI so the daily note is shown in a split', async () => {
    const cli = await callRegisteredTool(registerPrependDailyTool, { content: 'Entry', open: true, paneType: 'split' })

    expect(cli.run).toHaveBeenCalledWith('daily:prepend', { content: 'Entry', open: true, paneType: 'split' })
  })

  it('exposes open as an optional boolean in the input schema', () => {
    const server = { registerTool: vi.fn() }
    registerPrependDailyTool(server as never, makeCli())
    const { inputSchema } = server.registerTool.mock.calls[0][1]
    expect(inputSchema.open.safeParse(true).success).toBe(true)
    expect(inputSchema.open.safeParse(undefined).success).toBe(true)
    expect(inputSchema.open.safeParse('yes').success).toBe(false)
  })

  it.each(['tab', 'split', 'window'])('accepts paneType %s', (paneType) => {
    const server = { registerTool: vi.fn() }
    registerPrependDailyTool(server as never, makeCli())
    const { inputSchema } = server.registerTool.mock.calls[0][1]
    expect(inputSchema.paneType.safeParse(paneType).success).toBe(true)
  })

  it('rejects an unknown paneType and accepts none', () => {
    const server = { registerTool: vi.fn() }
    registerPrependDailyTool(server as never, makeCli())
    const { inputSchema } = server.registerTool.mock.calls[0][1]
    expect(inputSchema.paneType.safeParse('popup').success).toBe(false)
    expect(inputSchema.paneType.safeParse(undefined).success).toBe(true)
  })
})
