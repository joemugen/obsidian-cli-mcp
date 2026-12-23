import { vi, describe, it, expect, beforeEach } from 'vitest'
import type { ObsidianCliService } from '../../../src/services/obsidian-cli.service.js'
import { publishRemoveHandler, registerPublishRemoveTool } from '../../../src/tools/publish/publish-remove.tool.js'

const makeCli = () => ({ run: vi.fn() }) as unknown as ObsidianCliService

describe('publishRemoveHandler', () => {
  let cli: ObsidianCliService

  beforeEach(() => { cli = makeCli() })

  it('calls CLI publish:remove command with file, path and vault', async () => {
    vi.mocked(cli.run).mockResolvedValueOnce('')

    await publishRemoveHandler({ file: 'My Note', path: 'folder/note.md', vault: 'MyVault' }, cli)

    expect(cli.run).toHaveBeenCalledWith('publish:remove', { file: 'My Note', path: 'folder/note.md', vault: 'MyVault' })
  })

  it('returns the CLI output as text content', async () => {
    vi.mocked(cli.run).mockResolvedValueOnce('Removed: folder/note.md')

    const result = await publishRemoveHandler({ file: undefined, path: 'folder/note.md', vault: undefined }, cli)

    expect(result).toEqual({ content: [{ type: 'text', text: 'Removed: folder/note.md' }] })
  })

  it('returns a confirmation text when the CLI prints nothing', async () => {
    vi.mocked(cli.run).mockResolvedValueOnce('')

    const result = await publishRemoveHandler({ file: undefined, path: 'folder/note.md', vault: undefined }, cli)

    expect(result).toEqual({ content: [{ type: 'text', text: 'Note removed from the publish selection.' }] })
  })

  it('returns isError:true when the Publish core plugin is disabled', async () => {
    vi.mocked(cli.run).mockResolvedValueOnce('Error: Command "publish:remove" not found.')

    const result = await publishRemoveHandler({ file: undefined, path: undefined, vault: undefined }, cli)

    expect(result).toEqual({ isError: true, content: [{ type: 'text', text: 'Error: Command "publish:remove" not found.' }] })
  })

  it('returns isError:true when CLI throws', async () => {
    vi.mocked(cli.run).mockRejectedValueOnce(new Error('CLI error'))

    const result = await publishRemoveHandler({ file: undefined, path: undefined, vault: undefined }, cli)

    expect(result).toEqual({ isError: true, content: [{ type: 'text', text: 'CLI error' }] })
  })
})

describe('registerPublishRemoveTool', () => {
  const register = () => {
    const server = { registerTool: vi.fn() }
    registerPublishRemoveTool(server as never, makeCli())
    return server
  }

  it('registers tool with name obsidian_publish_remove', () => {
    expect(register().registerTool).toHaveBeenCalledWith('obsidian_publish_remove', expect.objectContaining({ title: 'Publish Remove' }), expect.any(Function))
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
})
