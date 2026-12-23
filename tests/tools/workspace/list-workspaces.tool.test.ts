import { vi, describe, it, expect, beforeEach } from 'vitest'
import type { ObsidianCliService } from '../../../src/services/obsidian-cli.service.js'
import { listWorkspacesHandler, registerListWorkspacesTool } from '../../../src/tools/workspace/list-workspaces.tool.js'

const makeCli = () => ({ run: vi.fn() }) as unknown as ObsidianCliService

describe('listWorkspacesHandler', () => {
  let cli: ObsidianCliService

  beforeEach(() => { cli = makeCli() })

  it('calls CLI workspaces command', async () => {
    vi.mocked(cli.run).mockResolvedValueOnce('daily\nwork')

    await listWorkspacesHandler({ vault: 'MyVault' }, cli)

    expect(cli.run).toHaveBeenCalledWith('workspaces', { vault: 'MyVault' })
  })

  it('returns the CLI output as text content', async () => {
    vi.mocked(cli.run).mockResolvedValueOnce('daily\nwork')

    const result = await listWorkspacesHandler({ vault: undefined }, cli)

    expect(result).toEqual({ content: [{ type: 'text', text: 'daily\nwork' }] })
  })

  it('returns isError:true when the Workspaces core plugin is disabled', async () => {
    vi.mocked(cli.run).mockResolvedValueOnce('Error: Command "workspaces" not found. Did you mean: workspace?')

    const result = await listWorkspacesHandler({ vault: undefined }, cli)

    expect(result.isError).toBe(true)
  })

  it('returns isError:true when CLI throws', async () => {
    vi.mocked(cli.run).mockRejectedValueOnce(new Error('CLI error'))

    const result = await listWorkspacesHandler({ vault: undefined }, cli)

    expect(result).toEqual({ isError: true, content: [{ type: 'text', text: 'CLI error' }] })
  })
})

describe('registerListWorkspacesTool', () => {
  it('registers tool with name obsidian_list_workspaces', () => {
    const server = { registerTool: vi.fn() }
    registerListWorkspacesTool(server as never, makeCli())
    expect(server.registerTool).toHaveBeenCalledWith('obsidian_list_workspaces', expect.objectContaining({ title: 'List Workspaces' }), expect.any(Function))
  })

  it('mentions the required core plugin in the description', () => {
    const server = { registerTool: vi.fn() }
    registerListWorkspacesTool(server as never, makeCli())
    expect(server.registerTool.mock.calls[0][1].description).toContain('Workspaces core plugin')
  })
})
