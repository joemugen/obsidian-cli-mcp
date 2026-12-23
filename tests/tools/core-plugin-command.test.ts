import { vi, describe, it, expect, beforeEach } from 'vitest'
import type { ObsidianCliService } from '../../src/services/obsidian-cli.service.js'
import { runCorePluginCommand } from '../../src/tools/core-plugin-command.js'

const makeCli = () => ({ run: vi.fn() }) as unknown as ObsidianCliService

describe('runCorePluginCommand', () => {
  let cli: ObsidianCliService

  beforeEach(() => {
    cli = makeCli()
  })

  it('runs the CLI command with the given params', async () => {
    vi.mocked(cli.run).mockResolvedValueOnce('ok')

    await runCorePluginCommand(cli, 'workspaces', { vault: 'MyVault' }, 'Done.')

    expect(cli.run).toHaveBeenCalledWith('workspaces', { vault: 'MyVault' })
  })

  it('returns the CLI output as text content', async () => {
    vi.mocked(cli.run).mockResolvedValueOnce('daily\nwork')

    const result = await runCorePluginCommand(cli, 'workspaces', {}, 'Done.')

    expect(result).toEqual({ content: [{ type: 'text', text: 'daily\nwork' }] })
  })

  it('falls back to the confirmation text when the CLI prints nothing', async () => {
    vi.mocked(cli.run).mockResolvedValueOnce('')

    const result = await runCorePluginCommand(cli, 'workspace:save', { name: 'work' }, 'Workspace saved.')

    expect(result).toEqual({ content: [{ type: 'text', text: 'Workspace saved.' }] })
  })

  it('returns isError:true when the CLI prints an Error line on stdout, as it does when the core plugin is disabled', async () => {
    vi.mocked(cli.run).mockResolvedValueOnce('Error: Command "workspaces" not found. Did you mean: workspace?')

    const result = await runCorePluginCommand(cli, 'workspaces', {}, 'Done.')

    expect(result).toEqual({
      isError: true,
      content: [{ type: 'text', text: 'Error: Command "workspaces" not found. Did you mean: workspace?' }],
    })
  })

  it('returns isError:true when the CLI call rejects', async () => {
    vi.mocked(cli.run).mockRejectedValueOnce(new Error('spawn obsidian ENOENT'))

    const result = await runCorePluginCommand(cli, 'workspaces', {}, 'Done.')

    expect(result).toEqual({ isError: true, content: [{ type: 'text', text: 'spawn obsidian ENOENT' }] })
  })

  it('does not treat output that merely contains the word Error as a failure', async () => {
    vi.mocked(cli.run).mockResolvedValueOnce('Errors-to-fix')

    const result = await runCorePluginCommand(cli, 'workspaces', {}, 'Done.')

    expect(result).not.toHaveProperty('isError')
  })
})

describe('runCorePluginCommand with padded output', () => {
  it('detects an Error line preceded by whitespace', async () => {
    const cli = makeCli()
    vi.mocked(cli.run).mockResolvedValueOnce('\r\n  Error: nope')

    const result = await runCorePluginCommand(cli, 'workspaces', {}, 'Done.')

    expect(result).toHaveProperty('isError', true)
  })
})
