import { vi, describe, it, expect, beforeEach } from 'vitest'
import type { ObsidianCliService } from '../../../src/services/obsidian-cli.service.js'
import { createNoteHandler, registerCreateNoteTool } from '../../../src/tools/notes/create-note.tool.js'
import { callRegisteredTool } from '../../helpers/call-registered-tool.js'

const makeCli = () => ({ run: vi.fn() }) as unknown as ObsidianCliService

describe('createNoteHandler', () => {
  let cli: ObsidianCliService

  beforeEach(() => {
    cli = makeCli()
  })

  it('calls CLI create command with name and content', async () => {
    vi.mocked(cli.run).mockResolvedValueOnce('')

    await createNoteHandler({ name: 'New Note', content: '# New Note', path: undefined, template: undefined, overwrite: undefined, vault: undefined, raw: undefined }, cli)

    expect(cli.run).toHaveBeenCalledWith('create', {
      name: 'New Note',
      content: '# New Note',
      path: undefined,
      template: undefined,
      overwrite: undefined,
      vault: undefined,
    })
  })

  it('returns success confirmation text', async () => {
    vi.mocked(cli.run).mockResolvedValueOnce('')

    const result = await createNoteHandler({ name: 'New Note', content: undefined, path: undefined, template: undefined, overwrite: undefined, vault: undefined, raw: undefined }, cli)

    expect(result.content[0].type).toBe('text')
  })

  it('returns isError:true when CLI throws', async () => {
    vi.mocked(cli.run).mockRejectedValueOnce(new Error('File already exists'))

    const result = await createNoteHandler({ name: 'Existing', content: undefined, path: undefined, template: undefined, overwrite: undefined, vault: undefined, raw: undefined }, cli)

    expect(result).toEqual({
      isError: true,
      content: [{ type: 'text', text: 'File already exists' }],
    })
  })

  it('passes raw to the CLI so backslashes are kept as typed', async () => {
    vi.mocked(cli.run).mockResolvedValueOnce('')

    await createNoteHandler({ name: 'New Note', content: 'C:\\new \\theta', path: undefined, template: undefined, overwrite: undefined, vault: undefined, raw: true }, cli)

    expect(cli.run).toHaveBeenCalledWith('create', expect.objectContaining({ raw: true }))
  })
})

describe('registerCreateNoteTool', () => {
  it('registers tool with name obsidian_create_note', () => {
    const server = { registerTool: vi.fn() }
    registerCreateNoteTool(server as never, makeCli())
    expect(server.registerTool).toHaveBeenCalledWith('obsidian_create_note', expect.objectContaining({ title: 'Create Note' }), expect.any(Function))
  })

  it('exposes an optional raw boolean in the input schema', () => {
    const server = { registerTool: vi.fn() }
    registerCreateNoteTool(server as never, makeCli())
    const { inputSchema } = server.registerTool.mock.calls[0][1]
    expect(inputSchema.raw.safeParse(true).success).toBe(true)
    expect(inputSchema.raw.safeParse(undefined).success).toBe(true)
    expect(inputSchema.raw.safeParse('yes').success).toBe(false)
    expect(inputSchema.raw.description).toContain('1.16')
  })
})

describe('obsidian_create_note UI options', () => {
  it('sends open and newtab to the CLI so the new note is shown in a new tab', async () => {
    const cli = await callRegisteredTool(registerCreateNoteTool, { name: 'New Note', open: true, newtab: true })

    expect(cli.run).toHaveBeenCalledWith('create', { name: 'New Note', open: true, newtab: true })
  })

  it('exposes open and newtab as optional booleans in the input schema', () => {
    const server = { registerTool: vi.fn() }
    registerCreateNoteTool(server as never, makeCli())
    const { inputSchema } = server.registerTool.mock.calls[0][1]
    expect(inputSchema.open.safeParse(true).success).toBe(true)
    expect(inputSchema.open.safeParse(undefined).success).toBe(true)
    expect(inputSchema.open.safeParse('yes').success).toBe(false)
    expect(inputSchema.newtab.safeParse(true).success).toBe(true)
    expect(inputSchema.newtab.safeParse(undefined).success).toBe(true)
    expect(inputSchema.newtab.safeParse('yes').success).toBe(false)
  })
})
