import { vi, describe, it, expect, beforeEach } from 'vitest'
import type { ObsidianCliService } from '../../../src/services/obsidian-cli.service.js'
import { publishOpenHandler, registerPublishOpenTool } from '../../../src/tools/publish/publish-open.tool.js'

const makeCli = () => ({ run: vi.fn() }) as unknown as ObsidianCliService

describe('publishOpenHandler', () => {
  let cli: ObsidianCliService

  beforeEach(() => { cli = makeCli() })

  it('calls CLI publish:open command with file, path and vault', async () => {
    vi.mocked(cli.run).mockResolvedValueOnce('')

    await publishOpenHandler({ file: 'My Note', path: 'folder/note.md', vault: 'MyVault' }, cli)

    expect(cli.run).toHaveBeenCalledWith('publish:open', { file: 'My Note', path: 'folder/note.md', vault: 'MyVault' })
  })

  it('returns the CLI output as text content', async () => {
    vi.mocked(cli.run).mockResolvedValueOnce('Opened: folder/note.md')

    const result = await publishOpenHandler({ file: undefined, path: 'folder/note.md', vault: undefined }, cli)

    expect(result).toEqual({ content: [{ type: 'text', text: 'Opened: folder/note.md' }] })
  })

  it('returns a confirmation text when the CLI prints nothing', async () => {
    vi.mocked(cli.run).mockResolvedValueOnce('')

    const result = await publishOpenHandler({ file: undefined, path: 'folder/note.md', vault: undefined }, cli)

    expect(result).toEqual({ content: [{ type: 'text', text: 'Published note opened.' }] })
  })

  it('returns isError:true when the Publish core plugin is disabled', async () => {
    vi.mocked(cli.run).mockResolvedValueOnce('Error: Command "publish:open" not found.')

    const result = await publishOpenHandler({ file: undefined, path: undefined, vault: undefined }, cli)

    expect(result).toEqual({ isError: true, content: [{ type: 'text', text: 'Error: Command "publish:open" not found.' }] })
  })

  it('returns isError:true when CLI throws', async () => {
    vi.mocked(cli.run).mockRejectedValueOnce(new Error('CLI error'))

    const result = await publishOpenHandler({ file: undefined, path: undefined, vault: undefined }, cli)

    expect(result).toEqual({ isError: true, content: [{ type: 'text', text: 'CLI error' }] })
  })
})

describe('registerPublishOpenTool', () => {
  const register = () => {
    const server = { registerTool: vi.fn() }
    registerPublishOpenTool(server as never, makeCli())
    return server
  }

  it('registers tool with name obsidian_publish_open', () => {
    expect(register().registerTool).toHaveBeenCalledWith('obsidian_publish_open', expect.objectContaining({ title: 'Publish Open' }), expect.any(Function))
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
