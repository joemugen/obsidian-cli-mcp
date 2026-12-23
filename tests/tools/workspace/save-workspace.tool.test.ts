import { vi, describe, it, expect, beforeEach } from 'vitest'
import type { ObsidianCliService } from '../../../src/services/obsidian-cli.service.js'
import { saveWorkspaceHandler, registerSaveWorkspaceTool } from '../../../src/tools/workspace/save-workspace.tool.js'

const makeCli = () => ({ run: vi.fn() }) as unknown as ObsidianCliService

describe('saveWorkspaceHandler', () => {
  let cli: ObsidianCliService

  beforeEach(() => { cli = makeCli() })

  it('calls CLI workspace:save command with the workspace name', async () => {
    vi.mocked(cli.run).mockResolvedValueOnce('')

    await saveWorkspaceHandler({ name: 'work', vault: 'MyVault' }, cli)

    expect(cli.run).toHaveBeenCalledWith('workspace:save', { name: 'work', vault: 'MyVault' })
  })

  it('returns the CLI output as text content', async () => {
    vi.mocked(cli.run).mockResolvedValueOnce('Workspace saved: work')

    const result = await saveWorkspaceHandler({ name: 'work', vault: undefined }, cli)

    expect(result).toEqual({ content: [{ type: 'text', text: 'Workspace saved: work' }] })
  })

  it('returns a confirmation text when the CLI prints nothing', async () => {
    vi.mocked(cli.run).mockResolvedValueOnce('')

    const result = await saveWorkspaceHandler({ name: 'work', vault: undefined }, cli)

    expect(result).toEqual({ content: [{ type: 'text', text: 'Workspace saved.' }] })
  })

  it('returns isError:true when the Workspaces core plugin is disabled', async () => {
    vi.mocked(cli.run).mockResolvedValueOnce('Error: Command "workspace:save" not found.')

    const result = await saveWorkspaceHandler({ name: 'work', vault: undefined }, cli)

    expect(result).toEqual({ isError: true, content: [{ type: 'text', text: 'Error: Command "workspace:save" not found.' }] })
  })

  it('returns isError:true when CLI throws', async () => {
    vi.mocked(cli.run).mockRejectedValueOnce(new Error('CLI error'))

    const result = await saveWorkspaceHandler({ name: 'work', vault: undefined }, cli)

    expect(result).toEqual({ isError: true, content: [{ type: 'text', text: 'CLI error' }] })
  })
})

describe('registerSaveWorkspaceTool', () => {
  const register = () => {
    const server = { registerTool: vi.fn() }
    registerSaveWorkspaceTool(server as never, makeCli())
    return server
  }

  it('registers tool with name obsidian_save_workspace', () => {
    expect(register().registerTool).toHaveBeenCalledWith('obsidian_save_workspace', expect.objectContaining({ title: 'Save Workspace' }), expect.any(Function))
  })

  it('mentions the required core plugin in the description', () => {
    expect(register().registerTool.mock.calls[0][1].description).toContain('Workspaces core plugin')
  })

  it('accepts an optional workspace name', () => {
    const { inputSchema } = register().registerTool.mock.calls[0][1]
    expect(inputSchema.name.safeParse(undefined).success).toBe(true)
    expect(inputSchema.name.safeParse('work').success).toBe(true)
  })
})
