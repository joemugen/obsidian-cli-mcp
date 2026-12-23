import { vi, describe, it, expect, beforeEach } from 'vitest'
import type { ObsidianCliService } from '../../../src/services/obsidian-cli.service.js'
import { restartAppHandler, registerRestartAppTool } from '../../../src/tools/lifecycle/restart-app.tool.js'

const makeCli = () => ({ run: vi.fn() }) as unknown as ObsidianCliService

describe('restartAppHandler', () => {
  let cli: ObsidianCliService

  beforeEach(() => {
    cli = makeCli()
  })

  it('calls CLI restart with the vault', async () => {
    vi.mocked(cli.run).mockResolvedValueOnce('')

    await restartAppHandler({ vault: 'MyVault' }, cli)

    expect(cli.run).toHaveBeenCalledWith('restart', { vault: 'MyVault' })
  })

  it('returns the CLI output as text content', async () => {
    vi.mocked(cli.run).mockResolvedValueOnce('Restarting')

    const result = await restartAppHandler({ vault: undefined }, cli)

    expect(result).toEqual({ content: [{ type: 'text', text: 'Restarting' }] })
  })

  it('returns a confirmation text when the CLI prints nothing', async () => {
    vi.mocked(cli.run).mockResolvedValueOnce('')

    const result = await restartAppHandler({ vault: undefined }, cli)

    expect(result).toEqual({ content: [{ type: 'text', text: 'App restart requested.' }] })
  })

  it('returns isError:true when the CLI prints an Error line', async () => {
    vi.mocked(cli.run).mockResolvedValueOnce('Error: cannot restart')

    const result = await restartAppHandler({ vault: undefined }, cli)

    expect(result).toEqual({ isError: true, content: [{ type: 'text', text: 'Error: cannot restart' }] })
  })

  it('returns isError:true when the CLI cannot be spawned', async () => {
    vi.mocked(cli.run).mockRejectedValueOnce(new Error('spawn obsidian ENOENT'))

    const result = await restartAppHandler({ vault: undefined }, cli)

    expect(result).toEqual({ isError: true, content: [{ type: 'text', text: 'spawn obsidian ENOENT' }] })
  })
})

describe('registerRestartAppTool', () => {
  it('registers tool with name obsidian_restart_app', () => {
    const server = { registerTool: vi.fn() }
    registerRestartAppTool(server as never, makeCli())
    expect(server.registerTool).toHaveBeenCalledWith('obsidian_restart_app', expect.objectContaining({ title: 'Restart App' }), expect.any(Function))
  })
})
