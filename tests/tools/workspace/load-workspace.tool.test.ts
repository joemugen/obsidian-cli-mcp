import { vi, describe, it, expect, beforeEach } from 'vitest'
import type { ObsidianCliService } from '../../../src/services/obsidian-cli.service.js'
import { loadWorkspaceHandler, registerLoadWorkspaceTool } from '../../../src/tools/workspace/load-workspace.tool.js'

const makeCli = () => ({ run: vi.fn() }) as unknown as ObsidianCliService

describe('loadWorkspaceHandler', () => {
  let cli: ObsidianCliService

  beforeEach(() => { cli = makeCli() })

  it('calls CLI workspace:load command with the workspace name', async () => {
    vi.mocked(cli.run).mockResolvedValueOnce('')

    await loadWorkspaceHandler({ name: 'work', vault: 'MyVault' }, cli)

    expect(cli.run).toHaveBeenCalledWith('workspace:load', { name: 'work', vault: 'MyVault' })
  })

  it('returns the CLI output as text content', async () => {
    vi.mocked(cli.run).mockResolvedValueOnce('Workspace loaded: work')

    const result = await loadWorkspaceHandler({ name: 'work', vault: undefined }, cli)

    expect(result).toEqual({ content: [{ type: 'text', text: 'Workspace loaded: work' }] })
  })

  it('returns a confirmation text when the CLI prints nothing', async () => {
    vi.mocked(cli.run).mockResolvedValueOnce('')

    const result = await loadWorkspaceHandler({ name: 'work', vault: undefined }, cli)

    expect(result).toEqual({ content: [{ type: 'text', text: 'Workspace loaded.' }] })
  })

  it('returns isError:true when the Workspaces core plugin is disabled', async () => {
    vi.mocked(cli.run).mockResolvedValueOnce('Error: Command "workspace:load" not found.')

    const result = await loadWorkspaceHandler({ name: 'work', vault: undefined }, cli)

    expect(result).toEqual({ isError: true, content: [{ type: 'text', text: 'Error: Command "workspace:load" not found.' }] })
  })

  it('returns isError:true when CLI throws', async () => {
    vi.mocked(cli.run).mockRejectedValueOnce(new Error('CLI error'))

    const result = await loadWorkspaceHandler({ name: 'work', vault: undefined }, cli)

    expect(result).toEqual({ isError: true, content: [{ type: 'text', text: 'CLI error' }] })
  })
})

describe('registerLoadWorkspaceTool', () => {
  const register = () => {
    const server = { registerTool: vi.fn() }
    registerLoadWorkspaceTool(server as never, makeCli())
    return server
  }

  it('registers tool with name obsidian_load_workspace', () => {
    expect(register().registerTool).toHaveBeenCalledWith('obsidian_load_workspace', expect.objectContaining({ title: 'Load Workspace' }), expect.any(Function))
  })

  it('mentions the required core plugin in the description', () => {
    expect(register().registerTool.mock.calls[0][1].description).toContain('Workspaces core plugin')
  })

  it('requires a workspace name', () => {
    const { inputSchema } = register().registerTool.mock.calls[0][1]
    expect(inputSchema.name.safeParse(undefined).success).toBe(false)
    expect(inputSchema.name.safeParse('work').success).toBe(true)
  })

  it('rejects an empty name', () => {
    const { inputSchema } = register().registerTool.mock.calls[0][1]
    expect(inputSchema.name.safeParse('').success).toBe(false)
  })
})
