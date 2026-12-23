import { vi, describe, it, expect, beforeEach } from 'vitest'
import type { ObsidianCliService } from '../../../src/services/obsidian-cli.service.js'
import { createUniqueNoteHandler, registerCreateUniqueNoteTool } from '../../../src/tools/notes/create-unique-note.tool.js'

const makeCli = () => ({ run: vi.fn() }) as unknown as ObsidianCliService

const noParams = { name: undefined, content: undefined, paneType: undefined, raw: undefined, vault: undefined }

describe('createUniqueNoteHandler', () => {
  let cli: ObsidianCliService

  beforeEach(() => {
    cli = makeCli()
  })

  it('calls CLI unique command with name, content and paneType', async () => {
    vi.mocked(cli.run).mockResolvedValueOnce('')

    await createUniqueNoteHandler({ ...noParams, name: 'idea', content: '# Idea', paneType: 'split', vault: 'MyVault' }, cli)

    expect(cli.run).toHaveBeenCalledWith('unique', { name: 'idea', content: '# Idea', paneType: 'split', raw: undefined, vault: 'MyVault' })
  })

  it('passes raw to the CLI so backslashes are kept as typed', async () => {
    vi.mocked(cli.run).mockResolvedValueOnce('')

    await createUniqueNoteHandler({ ...noParams, content: 'C:\\new \\theta', raw: true }, cli)

    expect(cli.run).toHaveBeenCalledWith('unique', expect.objectContaining({ raw: true }))
  })

  it('returns the CLI output as text content', async () => {
    vi.mocked(cli.run).mockResolvedValueOnce('Created: 202612231312.md')

    const result = await createUniqueNoteHandler(noParams, cli)

    expect(result).toEqual({ content: [{ type: 'text', text: 'Created: 202612231312.md' }] })
  })

  it('returns a confirmation text when the CLI prints nothing', async () => {
    vi.mocked(cli.run).mockResolvedValueOnce('')

    const result = await createUniqueNoteHandler(noParams, cli)

    expect(result).toEqual({ content: [{ type: 'text', text: 'Unique note created.' }] })
  })

  it('returns isError:true when the Unique note creator core plugin is disabled', async () => {
    vi.mocked(cli.run).mockResolvedValueOnce('Error: Command "unique" not found.')

    const result = await createUniqueNoteHandler(noParams, cli)

    expect(result).toEqual({ isError: true, content: [{ type: 'text', text: 'Error: Command "unique" not found.' }] })
  })

  it('returns isError:true when CLI throws', async () => {
    vi.mocked(cli.run).mockRejectedValueOnce(new Error('CLI error'))

    const result = await createUniqueNoteHandler(noParams, cli)

    expect(result).toEqual({ isError: true, content: [{ type: 'text', text: 'CLI error' }] })
  })
})

describe('registerCreateUniqueNoteTool', () => {
  const register = () => {
    const server = { registerTool: vi.fn() }
    registerCreateUniqueNoteTool(server as never, makeCli())
    return server
  }

  it('registers tool with name obsidian_create_unique_note', () => {
    expect(register().registerTool).toHaveBeenCalledWith('obsidian_create_unique_note', expect.objectContaining({ title: 'Create Unique Note' }), expect.any(Function))
  })

  it('mentions the required core plugin in the description', () => {
    expect(register().registerTool.mock.calls[0][1].description).toContain('Unique note creator')
  })

  it('exposes an optional raw boolean in the input schema', () => {
    const { inputSchema } = register().registerTool.mock.calls[0][1]
    expect(inputSchema.raw.safeParse(true).success).toBe(true)
    expect(inputSchema.raw.safeParse(undefined).success).toBe(true)
    expect(inputSchema.raw.safeParse('yes').success).toBe(false)
    expect(inputSchema.raw.description).toContain('1.16')
  })

  it('restricts paneType to tab, split or window', () => {
    const { inputSchema } = register().registerTool.mock.calls[0][1]
    expect(inputSchema.paneType.safeParse('window').success).toBe(true)
    expect(inputSchema.paneType.safeParse(undefined).success).toBe(true)
    expect(inputSchema.paneType.safeParse('sidebar').success).toBe(false)
  })
})
