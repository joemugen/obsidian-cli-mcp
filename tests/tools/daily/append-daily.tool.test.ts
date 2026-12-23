import { vi, describe, it, expect, beforeEach } from 'vitest'
import type { ObsidianCliService } from '../../../src/services/obsidian-cli.service.js'
import { appendDailyHandler, registerAppendDailyTool } from '../../../src/tools/daily/append-daily.tool.js'

const makeCli = () => ({ run: vi.fn() }) as unknown as ObsidianCliService

describe('appendDailyHandler', () => {
  let cli: ObsidianCliService

  beforeEach(() => { cli = makeCli() })

  it('calls CLI daily:append command with content', async () => {
    vi.mocked(cli.run).mockResolvedValueOnce('')
    await appendDailyHandler({ content: 'New entry', inline: undefined, vault: undefined, raw: undefined, heading: undefined }, cli)
    expect(cli.run).toHaveBeenCalledWith('daily:append', { content: 'New entry', inline: undefined, vault: undefined, raw: undefined })
  })

  it('returns isError:true when CLI throws', async () => {
    vi.mocked(cli.run).mockRejectedValueOnce(new Error('error'))
    const result = await appendDailyHandler({ content: 'text', inline: undefined, vault: undefined, raw: undefined, heading: undefined }, cli)
    expect(result.isError).toBe(true)
  })

  it('passes raw to the CLI so backslashes are kept as typed', async () => {
    vi.mocked(cli.run).mockResolvedValueOnce('')

    await appendDailyHandler({ content: 'C:\\new \\theta', inline: undefined, vault: undefined, raw: true }, cli)

    expect(cli.run).toHaveBeenCalledWith('daily:append', expect.objectContaining({ raw: true }))
  })

  it('passes heading to the CLI so content targets that section', async () => {
    vi.mocked(cli.run).mockResolvedValueOnce('')

    await appendDailyHandler({ content: 'Entry', inline: undefined, vault: undefined, raw: undefined, heading: 'Tasks' }, cli)

    expect(cli.run).toHaveBeenCalledWith('daily:append', expect.objectContaining({ heading: 'Tasks' }))
  })
})

describe('registerAppendDailyTool', () => {
  it('registers tool with name obsidian_append_daily', () => {
    const server = { registerTool: vi.fn() }
    registerAppendDailyTool(server as never, makeCli())
    expect(server.registerTool).toHaveBeenCalledWith('obsidian_append_daily', expect.objectContaining({ title: "Append to Daily Note" }), expect.any(Function))
  })

  it('exposes an optional raw boolean in the input schema', () => {
    const server = { registerTool: vi.fn() }
    registerAppendDailyTool(server as never, makeCli())
    const { inputSchema } = server.registerTool.mock.calls[0][1]
    expect(inputSchema.raw.safeParse(true).success).toBe(true)
    expect(inputSchema.raw.safeParse(undefined).success).toBe(true)
    expect(inputSchema.raw.safeParse('yes').success).toBe(false)
    expect(inputSchema.raw.description).toContain('1.16')
  })

  it('exposes an optional heading string in the input schema', () => {
    const server = { registerTool: vi.fn() }
    registerAppendDailyTool(server as never, makeCli())
    const { inputSchema } = server.registerTool.mock.calls[0][1]
    expect(inputSchema.heading.safeParse('Tasks').success).toBe(true)
    expect(inputSchema.heading.safeParse(undefined).success).toBe(true)
    expect(inputSchema.heading.safeParse(42).success).toBe(false)
  })
})
