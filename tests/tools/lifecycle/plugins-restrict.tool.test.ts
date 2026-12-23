import { vi, describe, it, expect, beforeEach } from 'vitest'
import type { ObsidianCliService } from '../../../src/services/obsidian-cli.service.js'
import { pluginsRestrictHandler, registerPluginsRestrictTool } from '../../../src/tools/lifecycle/plugins-restrict.tool.js'

const makeCli = () => ({ run: vi.fn() }) as unknown as ObsidianCliService

describe('pluginsRestrictHandler', () => {
  let cli: ObsidianCliService

  beforeEach(() => {
    cli = makeCli()
  })

  it('enables restricted mode with the bare on flag', async () => {
    vi.mocked(cli.run).mockResolvedValueOnce('')

    await pluginsRestrictHandler({ enabled: true, vault: 'MyVault' }, cli)

    expect(cli.run).toHaveBeenCalledWith('plugins:restrict', { on: true, vault: 'MyVault' })
  })

  it('disables restricted mode with the bare off flag', async () => {
    vi.mocked(cli.run).mockResolvedValueOnce('')

    await pluginsRestrictHandler({ enabled: false, vault: undefined }, cli)

    expect(cli.run).toHaveBeenCalledWith('plugins:restrict', { off: true, vault: undefined })
  })

  it('only checks the mode, without any flag, when enabled is omitted', async () => {
    vi.mocked(cli.run).mockResolvedValueOnce('Restricted mode: off')

    await pluginsRestrictHandler({ enabled: undefined, vault: undefined }, cli)

    expect(cli.run).toHaveBeenCalledWith('plugins:restrict', { vault: undefined })
  })

  it('returns the CLI output as text content', async () => {
    vi.mocked(cli.run).mockResolvedValueOnce('Restricted mode: on')

    const result = await pluginsRestrictHandler({ enabled: undefined, vault: undefined }, cli)

    expect(result).toEqual({ content: [{ type: 'text', text: 'Restricted mode: on' }] })
  })

  it('returns a confirmation text for each state when the CLI prints nothing', async () => {
    vi.mocked(cli.run).mockResolvedValue('')

    const enabled = await pluginsRestrictHandler({ enabled: true, vault: undefined }, cli)
    const disabled = await pluginsRestrictHandler({ enabled: false, vault: undefined }, cli)

    expect(enabled).toEqual({ content: [{ type: 'text', text: 'Restricted mode enabled.' }] })
    expect(disabled).toEqual({ content: [{ type: 'text', text: 'Restricted mode disabled.' }] })
  })

  it('returns isError:true when the CLI prints an Error line', async () => {
    vi.mocked(cli.run).mockResolvedValueOnce('Error: cannot change restricted mode')

    const result = await pluginsRestrictHandler({ enabled: true, vault: undefined }, cli)

    expect(result).toEqual({ isError: true, content: [{ type: 'text', text: 'Error: cannot change restricted mode' }] })
  })

  it('returns isError:true when the CLI cannot be spawned', async () => {
    vi.mocked(cli.run).mockRejectedValueOnce(new Error('spawn obsidian ENOENT'))

    const result = await pluginsRestrictHandler({ enabled: true, vault: undefined }, cli)

    expect(result).toEqual({ isError: true, content: [{ type: 'text', text: 'spawn obsidian ENOENT' }] })
  })
})

describe('registerPluginsRestrictTool', () => {
  it('registers tool with name obsidian_plugins_restrict', () => {
    const server = { registerTool: vi.fn() }
    registerPluginsRestrictTool(server as never, makeCli())
    expect(server.registerTool).toHaveBeenCalledWith('obsidian_plugins_restrict', expect.objectContaining({ title: 'Restricted Mode' }), expect.any(Function))
  })

  it('makes enabled optional so that omitting it checks the mode', () => {
    const server = { registerTool: vi.fn() }
    registerPluginsRestrictTool(server as never, makeCli())
    const { inputSchema } = server.registerTool.mock.calls[0][1]
    expect(inputSchema.enabled.safeParse(undefined).success).toBe(true)
    expect(inputSchema.enabled.safeParse(true).success).toBe(true)
    expect(inputSchema.enabled.safeParse('on').success).toBe(false)
  })
})
