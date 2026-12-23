import { vi, describe, it, expect, beforeEach } from 'vitest'
import type { ObsidianCliService } from '../../../src/services/obsidian-cli.service.js'
import { reloadPluginHandler, registerReloadPluginTool } from '../../../src/tools/dev/reload-plugin.tool.js'
import { callRegisteredTool } from '../../helpers/call-registered-tool.js'

const makeCli = () => ({ run: vi.fn() }) as unknown as ObsidianCliService

describe('reloadPluginHandler', () => {
  let cli: ObsidianCliService

  beforeEach(() => {
    cli = makeCli()
  })

  it('calls CLI plugin:reload with id and vault', async () => {
    vi.mocked(cli.run).mockResolvedValueOnce('')

    await reloadPluginHandler({ id: 'dataview', vault: 'MyVault' }, cli)

    expect(cli.run).toHaveBeenCalledWith('plugin:reload', { id: 'dataview', vault: 'MyVault' })
  })

  it('returns the CLI output as text content', async () => {
    vi.mocked(cli.run).mockResolvedValueOnce('Reloaded: dataview')

    const result = await reloadPluginHandler({ id: 'dataview', vault: undefined }, cli)

    expect(result).toEqual({ content: [{ type: 'text', text: 'Reloaded: dataview' }] })
  })

  it('returns a confirmation text when the CLI prints nothing', async () => {
    vi.mocked(cli.run).mockResolvedValueOnce('')

    const result = await reloadPluginHandler({ id: 'dataview', vault: undefined }, cli)

    expect(result).toEqual({ content: [{ type: 'text', text: 'Plugin reloaded.' }] })
  })

  it('returns isError:true when the CLI prints an Error line', async () => {
    vi.mocked(cli.run).mockResolvedValueOnce('Error: Plugin "nope" not found')

    const result = await reloadPluginHandler({ id: 'nope', vault: undefined }, cli)

    expect(result).toEqual({ isError: true, content: [{ type: 'text', text: 'Error: Plugin "nope" not found' }] })
  })

  it('returns isError:true when the CLI cannot be spawned', async () => {
    vi.mocked(cli.run).mockRejectedValueOnce(new Error('spawn obsidian ENOENT'))

    const result = await reloadPluginHandler({ id: 'dataview', vault: undefined }, cli)

    expect(result).toEqual({ isError: true, content: [{ type: 'text', text: 'spawn obsidian ENOENT' }] })
  })
})

describe('registerReloadPluginTool', () => {
  it('registers tool with name obsidian_reload_plugin', () => {
    const server = { registerTool: vi.fn() }
    registerReloadPluginTool(server as never, makeCli())
    expect(server.registerTool).toHaveBeenCalledWith('obsidian_reload_plugin', expect.objectContaining({ title: 'Reload Plugin' }), expect.any(Function))
  })

  it.each(['', '   '])('rejects an empty or blank id (%j)', async (value) => {
    await expect(callRegisteredTool(registerReloadPluginTool, { id: value })).rejects.toThrow()
  })
})
