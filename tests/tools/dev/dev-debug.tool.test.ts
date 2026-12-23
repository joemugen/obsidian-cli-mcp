import { vi, describe, it, expect, beforeEach } from 'vitest'
import type { ObsidianCliService } from '../../../src/services/obsidian-cli.service.js'
import { devDebugHandler, registerDevDebugTool } from '../../../src/tools/dev/dev-debug.tool.js'
import { callRegisteredTool } from '../../helpers/call-registered-tool.js'

const makeCli = () => ({ run: vi.fn() }) as unknown as ObsidianCliService

describe('devDebugHandler', () => {
  let cli: ObsidianCliService

  beforeEach(() => {
    cli = makeCli()
  })

  it('attaches the debugger with the bare on flag', async () => {
    vi.mocked(cli.run).mockResolvedValueOnce('')

    await devDebugHandler({ enabled: true, vault: 'MyVault' }, cli)

    expect(cli.run).toHaveBeenCalledWith('dev:debug', { on: true, vault: 'MyVault' })
  })

  it('detaches the debugger with the bare off flag', async () => {
    vi.mocked(cli.run).mockResolvedValueOnce('')

    await devDebugHandler({ enabled: false, vault: undefined }, cli)

    expect(cli.run).toHaveBeenCalledWith('dev:debug', { off: true, vault: undefined })
  })

  it('returns the CLI output as text content', async () => {
    vi.mocked(cli.run).mockResolvedValueOnce('Debugger attached')

    const result = await devDebugHandler({ enabled: true, vault: undefined }, cli)

    expect(result).toEqual({ content: [{ type: 'text', text: 'Debugger attached' }] })
  })

  it('returns a confirmation text when the CLI prints nothing', async () => {
    vi.mocked(cli.run).mockResolvedValueOnce('')

    const result = await devDebugHandler({ enabled: false, vault: undefined }, cli)

    expect(result).toEqual({ content: [{ type: 'text', text: 'Debugger detached.' }] })
  })

  it('returns isError:true when the CLI prints an Error line', async () => {
    vi.mocked(cli.run).mockResolvedValueOnce('Error: already attached')

    const result = await devDebugHandler({ enabled: true, vault: undefined }, cli)

    expect(result).toEqual({ isError: true, content: [{ type: 'text', text: 'Error: already attached' }] })
  })

  it('returns isError:true when the CLI cannot be spawned', async () => {
    vi.mocked(cli.run).mockRejectedValueOnce(new Error('spawn obsidian ENOENT'))

    const result = await devDebugHandler({ enabled: true, vault: undefined }, cli)

    expect(result).toEqual({ isError: true, content: [{ type: 'text', text: 'spawn obsidian ENOENT' }] })
  })
})

describe('registerDevDebugTool', () => {
  it('registers tool with name obsidian_dev_debug', () => {
    const server = { registerTool: vi.fn() }
    registerDevDebugTool(server as never, makeCli())
    expect(server.registerTool).toHaveBeenCalledWith('obsidian_dev_debug', expect.objectContaining({ title: 'Dev Debugger' }), expect.any(Function))
  })

  it('requires the enabled flag', async () => {
    await expect(callRegisteredTool(registerDevDebugTool, {})).rejects.toThrow()
  })
})
