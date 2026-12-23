import { vi, describe, it, expect, beforeEach } from 'vitest'
import type { ObsidianCliService } from '../../../src/services/obsidian-cli.service.js'
import { reloadVaultHandler, registerReloadVaultTool } from '../../../src/tools/lifecycle/reload-vault.tool.js'

const makeCli = () => ({ run: vi.fn() }) as unknown as ObsidianCliService

describe('reloadVaultHandler', () => {
  let cli: ObsidianCliService

  beforeEach(() => {
    cli = makeCli()
  })

  it('calls CLI reload with the vault', async () => {
    vi.mocked(cli.run).mockResolvedValueOnce('')

    await reloadVaultHandler({ vault: 'MyVault' }, cli)

    expect(cli.run).toHaveBeenCalledWith('reload', { vault: 'MyVault' })
  })

  it('returns the CLI output as text content', async () => {
    vi.mocked(cli.run).mockResolvedValueOnce('Reloading')

    const result = await reloadVaultHandler({ vault: undefined }, cli)

    expect(result).toEqual({ content: [{ type: 'text', text: 'Reloading' }] })
  })

  it('returns a confirmation text when the CLI prints nothing', async () => {
    vi.mocked(cli.run).mockResolvedValueOnce('')

    const result = await reloadVaultHandler({ vault: undefined }, cli)

    expect(result).toEqual({ content: [{ type: 'text', text: 'Vault reloaded.' }] })
  })

  it('returns isError:true when the CLI prints an Error line', async () => {
    vi.mocked(cli.run).mockResolvedValueOnce('Error: no vault open')

    const result = await reloadVaultHandler({ vault: undefined }, cli)

    expect(result).toEqual({ isError: true, content: [{ type: 'text', text: 'Error: no vault open' }] })
  })

  it('returns isError:true when the CLI cannot be spawned', async () => {
    vi.mocked(cli.run).mockRejectedValueOnce(new Error('spawn obsidian ENOENT'))

    const result = await reloadVaultHandler({ vault: undefined }, cli)

    expect(result).toEqual({ isError: true, content: [{ type: 'text', text: 'spawn obsidian ENOENT' }] })
  })
})

describe('registerReloadVaultTool', () => {
  it('registers tool with name obsidian_reload_vault', () => {
    const server = { registerTool: vi.fn() }
    registerReloadVaultTool(server as never, makeCli())
    expect(server.registerTool).toHaveBeenCalledWith('obsidian_reload_vault', expect.objectContaining({ title: 'Reload Vault' }), expect.any(Function))
  })
})
