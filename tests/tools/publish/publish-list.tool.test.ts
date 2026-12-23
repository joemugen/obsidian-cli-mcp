import { vi, describe, it, expect, beforeEach } from 'vitest'
import type { ObsidianCliService } from '../../../src/services/obsidian-cli.service.js'
import { publishListHandler, registerPublishListTool } from '../../../src/tools/publish/publish-list.tool.js'

const makeCli = () => ({ run: vi.fn() }) as unknown as ObsidianCliService

describe('publishListHandler', () => {
  let cli: ObsidianCliService

  beforeEach(() => { cli = makeCli() })

  it('calls CLI publish:list command', async () => {
    vi.mocked(cli.run).mockResolvedValueOnce('')

    await publishListHandler({ vault: 'MyVault' }, cli)

    expect(cli.run).toHaveBeenCalledWith('publish:list', { vault: 'MyVault' })
  })

  it('returns the CLI output as text content', async () => {
    vi.mocked(cli.run).mockResolvedValueOnce('notes/a.md')

    const result = await publishListHandler({ vault: undefined }, cli)

    expect(result).toEqual({ content: [{ type: 'text', text: 'notes/a.md' }] })
  })

  it('returns a placeholder text when the CLI prints nothing', async () => {
    vi.mocked(cli.run).mockResolvedValueOnce('')

    const result = await publishListHandler({ vault: undefined }, cli)

    expect(result).toEqual({ content: [{ type: 'text', text: 'No published notes.' }] })
  })

  it('returns isError:true when the Publish core plugin is disabled', async () => {
    vi.mocked(cli.run).mockResolvedValueOnce('Error: Command "publish:list" not found.')

    const result = await publishListHandler({ vault: undefined }, cli)

    expect(result).toEqual({ isError: true, content: [{ type: 'text', text: 'Error: Command "publish:list" not found.' }] })
  })

  it('returns isError:true when CLI throws', async () => {
    vi.mocked(cli.run).mockRejectedValueOnce(new Error('CLI error'))

    const result = await publishListHandler({ vault: undefined }, cli)

    expect(result).toEqual({ isError: true, content: [{ type: 'text', text: 'CLI error' }] })
  })
})

describe('registerPublishListTool', () => {
  const register = () => {
    const server = { registerTool: vi.fn() }
    registerPublishListTool(server as never, makeCli())
    return server
  }

  it('registers tool with name obsidian_publish_list', () => {
    expect(register().registerTool).toHaveBeenCalledWith('obsidian_publish_list', expect.objectContaining({ title: 'Publish List' }), expect.any(Function))
  })

  it('mentions the required core plugin in the description', () => {
    expect(register().registerTool.mock.calls[0][1].description).toContain('Publish core plugin')
  })
})
