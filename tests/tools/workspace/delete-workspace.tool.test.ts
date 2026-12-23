import { vi, describe, it, expect, beforeEach } from 'vitest'
import type { ObsidianCliService } from '../../../src/services/obsidian-cli.service.js'
import { deleteWorkspaceHandler, registerDeleteWorkspaceTool } from '../../../src/tools/workspace/delete-workspace.tool.js'

const makeCli = () => ({ run: vi.fn() }) as unknown as ObsidianCliService

describe('deleteWorkspaceHandler', () => {
  let cli: ObsidianCliService

  beforeEach(() => { cli = makeCli() })

  it('calls CLI workspace:delete command with the workspace name', async () => {
    vi.mocked(cli.run).mockResolvedValueOnce('')

    await deleteWorkspaceHandler({ name: 'work', vault: 'MyVault' }, cli)

    expect(cli.run).toHaveBeenCalledWith('workspace:delete', { name: 'work', vault: 'MyVault' })
  })

  it('returns the CLI output as text content', async () => {
    vi.mocked(cli.run).mockResolvedValueOnce('Workspace deleted: work')

    const result = await deleteWorkspaceHandler({ name: 'work', vault: undefined }, cli)

    expect(result).toEqual({ content: [{ type: 'text', text: 'Workspace deleted: work' }] })
  })

  it('returns a confirmation text when the CLI prints nothing', async () => {
    vi.mocked(cli.run).mockResolvedValueOnce('')

    const result = await deleteWorkspaceHandler({ name: 'work', vault: undefined }, cli)

    expect(result).toEqual({ content: [{ type: 'text', text: 'Workspace deleted.' }] })
  })

  it('returns isError:true when the Workspaces core plugin is disabled', async () => {
    vi.mocked(cli.run).mockResolvedValueOnce('Error: Command "workspace:delete" not found.')

    const result = await deleteWorkspaceHandler({ name: 'work', vault: undefined }, cli)

    expect(result).toEqual({ isError: true, content: [{ type: 'text', text: 'Error: Command "workspace:delete" not found.' }] })
  })

  it('returns isError:true when CLI throws', async () => {
    vi.mocked(cli.run).mockRejectedValueOnce(new Error('CLI error'))

    const result = await deleteWorkspaceHandler({ name: 'work', vault: undefined }, cli)

    expect(result).toEqual({ isError: true, content: [{ type: 'text', text: 'CLI error' }] })
  })
})

describe('registerDeleteWorkspaceTool', () => {
  const register = () => {
    const server = { registerTool: vi.fn() }
    registerDeleteWorkspaceTool(server as never, makeCli())
    return server
  }

  it('registers tool with name obsidian_delete_workspace', () => {
    expect(register().registerTool).toHaveBeenCalledWith('obsidian_delete_workspace', expect.objectContaining({ title: 'Delete Workspace' }), expect.any(Function))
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

  it('is annotated as destructive so clients ask before running it', () => {
    expect(register().registerTool.mock.calls[0][1].annotations).toEqual(expect.objectContaining({ destructiveHint: true }))
  })
})
