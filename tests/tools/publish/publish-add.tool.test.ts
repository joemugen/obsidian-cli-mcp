import { vi, describe, it, expect, beforeEach } from 'vitest'
import type { ObsidianCliService } from '../../../src/services/obsidian-cli.service.js'
import { publishAddHandler, registerPublishAddTool } from '../../../src/tools/publish/publish-add.tool.js'

const makeCli = () => ({ run: vi.fn() }) as unknown as ObsidianCliService

describe('publishAddHandler', () => {
  let cli: ObsidianCliService

  beforeEach(() => { cli = makeCli() })

  it('calls CLI publish:add command with file, path and vault', async () => {
    vi.mocked(cli.run).mockResolvedValueOnce('')

    await publishAddHandler({ file: 'My Note', path: 'folder/note.md', vault: 'MyVault' }, cli)

    expect(cli.run).toHaveBeenCalledWith('publish:add', { file: 'My Note', path: 'folder/note.md', vault: 'MyVault' })
  })

  it('returns the CLI output as text content', async () => {
    vi.mocked(cli.run).mockResolvedValueOnce('Added: folder/note.md')

    const result = await publishAddHandler({ file: undefined, path: 'folder/note.md', vault: undefined }, cli)

    expect(result).toEqual({ content: [{ type: 'text', text: 'Added: folder/note.md' }] })
  })

  it('returns a confirmation text when the CLI prints nothing', async () => {
    vi.mocked(cli.run).mockResolvedValueOnce('')

    const result = await publishAddHandler({ file: undefined, path: 'folder/note.md', vault: undefined }, cli)

    expect(result).toEqual({ content: [{ type: 'text', text: 'Note added to the publish selection.' }] })
  })

  it('returns isError:true when the Publish core plugin is disabled', async () => {
    vi.mocked(cli.run).mockResolvedValueOnce('Error: Command "publish:add" not found.')

    const result = await publishAddHandler({ file: undefined, path: 'folder/note.md', vault: undefined }, cli)

    expect(result).toEqual({ isError: true, content: [{ type: 'text', text: 'Error: Command "publish:add" not found.' }] })
  })

  it.each([
    ['neither file nor path', { file: undefined, path: undefined }],
    ['empty file and path', { file: '', path: '' }],
  ])('refuses to run without a target (%s) so the CLI cannot fall back to the active note', async (_label, target) => {
    const result = await publishAddHandler({ ...target, vault: undefined }, cli)

    expect(cli.run).not.toHaveBeenCalled()
    expect(result).toEqual({
      isError: true,
      content: [{ type: 'text', text: 'Provide file or path: the note to act on must be explicit.' }],
    })
  })

  it('runs with file alone', async () => {
    vi.mocked(cli.run).mockResolvedValueOnce('')

    await publishAddHandler({ file: 'My Note', path: undefined, vault: undefined }, cli)

    expect(cli.run).toHaveBeenCalledWith('publish:add', { file: 'My Note', path: undefined, vault: undefined })
  })

  it('returns isError:true when CLI throws', async () => {
    vi.mocked(cli.run).mockRejectedValueOnce(new Error('CLI error'))

    const result = await publishAddHandler({ file: undefined, path: 'folder/note.md', vault: undefined }, cli)

    expect(result).toEqual({ isError: true, content: [{ type: 'text', text: 'CLI error' }] })
  })
})

describe('registerPublishAddTool', () => {
  const register = () => {
    const server = { registerTool: vi.fn() }
    registerPublishAddTool(server as never, makeCli())
    return server
  }

  it('registers tool with name obsidian_publish_add', () => {
    expect(register().registerTool).toHaveBeenCalledWith('obsidian_publish_add', expect.objectContaining({ title: 'Publish Add' }), expect.any(Function))
  })

  it('mentions the required core plugin in the description', () => {
    expect(register().registerTool.mock.calls[0][1].description).toContain('Publish core plugin')
  })

  it('exposes optional file and path in the input schema', () => {
    const { inputSchema } = register().registerTool.mock.calls[0][1]
    expect(inputSchema.file.safeParse(undefined).success).toBe(true)
    expect(inputSchema.path.safeParse(undefined).success).toBe(true)
    expect(inputSchema.path.safeParse('folder/note.md').success).toBe(true)
  })

  it('is annotated as destructive so clients ask before running it', () => {
    expect(register().registerTool.mock.calls[0][1].annotations).toEqual(expect.objectContaining({ destructiveHint: true }))
  })
})
