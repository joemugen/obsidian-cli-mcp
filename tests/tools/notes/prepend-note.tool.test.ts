import { vi, describe, it, expect, beforeEach } from 'vitest'
import type { ObsidianCliService } from '../../../src/services/obsidian-cli.service.js'
import { prependNoteHandler, registerPrependNoteTool } from '../../../src/tools/notes/prepend-note.tool.js'

const makeCli = () => ({ run: vi.fn() }) as unknown as ObsidianCliService

describe('prependNoteHandler', () => {
  let cli: ObsidianCliService

  beforeEach(() => {
    cli = makeCli()
  })

  it('calls CLI prepend command with content', async () => {
    vi.mocked(cli.run).mockResolvedValueOnce('')

    await prependNoteHandler({ file: 'My Note', content: 'Intro', path: undefined, inline: undefined, vault: undefined, raw: undefined, heading: undefined }, cli)

    expect(cli.run).toHaveBeenCalledWith('prepend', {
      file: 'My Note',
      content: 'Intro',
      path: undefined,
      inline: undefined,
      vault: undefined,
    })
  })

  it('returns isError:true when CLI throws', async () => {
    vi.mocked(cli.run).mockRejectedValueOnce(new Error('Note not found'))

    const result = await prependNoteHandler({ file: 'Missing', content: 'text', path: undefined, inline: undefined, vault: undefined, raw: undefined, heading: undefined }, cli)

    expect(result.isError).toBe(true)
  })

  it('passes raw to the CLI so backslashes are kept as typed', async () => {
    vi.mocked(cli.run).mockResolvedValueOnce('')

    await prependNoteHandler({ file: 'My Note', content: 'C:\\new \\theta', path: undefined, inline: undefined, vault: undefined, raw: true }, cli)

    expect(cli.run).toHaveBeenCalledWith('prepend', expect.objectContaining({ raw: true }))
  })

  it('passes heading to the CLI so content targets that section', async () => {
    vi.mocked(cli.run).mockResolvedValueOnce('')

    await prependNoteHandler({ file: 'My Note', path: undefined, content: 'Entry', inline: undefined, vault: undefined, raw: undefined, heading: 'Tasks' }, cli)

    expect(cli.run).toHaveBeenCalledWith('prepend', expect.objectContaining({ heading: 'Tasks' }))
  })
})

describe('registerPrependNoteTool', () => {
  it('registers tool with name obsidian_prepend_note', () => {
    const server = { registerTool: vi.fn() }
    registerPrependNoteTool(server as never, makeCli())
    expect(server.registerTool).toHaveBeenCalledWith('obsidian_prepend_note', expect.objectContaining({ title: 'Prepend to Note' }), expect.any(Function))
  })

  it('exposes an optional raw boolean in the input schema', () => {
    const server = { registerTool: vi.fn() }
    registerPrependNoteTool(server as never, makeCli())
    const { inputSchema } = server.registerTool.mock.calls[0][1]
    expect(inputSchema.raw.safeParse(true).success).toBe(true)
    expect(inputSchema.raw.safeParse(undefined).success).toBe(true)
    expect(inputSchema.raw.safeParse('yes').success).toBe(false)
    expect(inputSchema.raw.description).toContain('1.16')
  })

  it('exposes an optional heading string in the input schema', () => {
    const server = { registerTool: vi.fn() }
    registerPrependNoteTool(server as never, makeCli())
    const { inputSchema } = server.registerTool.mock.calls[0][1]
    expect(inputSchema.heading.safeParse('Tasks').success).toBe(true)
    expect(inputSchema.heading.safeParse(undefined).success).toBe(true)
    expect(inputSchema.heading.safeParse(42).success).toBe(false)
  })
})
