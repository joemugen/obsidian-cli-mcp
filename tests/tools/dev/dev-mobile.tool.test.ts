import { vi, describe, it, expect, beforeEach } from 'vitest'
import type { ObsidianCliService } from '../../../src/services/obsidian-cli.service.js'
import { devMobileHandler, registerDevMobileTool } from '../../../src/tools/dev/dev-mobile.tool.js'
import { callRegisteredTool } from '../../helpers/call-registered-tool.js'

const makeCli = () => ({ run: vi.fn() }) as unknown as ObsidianCliService

describe('devMobileHandler', () => {
  let cli: ObsidianCliService

  beforeEach(() => {
    cli = makeCli()
  })

  it('enables mobile emulation with the bare on flag', async () => {
    vi.mocked(cli.run).mockResolvedValueOnce('')

    await devMobileHandler({ enabled: true, vault: 'MyVault' }, cli)

    expect(cli.run).toHaveBeenCalledWith('dev:mobile', { on: true, vault: 'MyVault' })
  })

  it('disables mobile emulation with the bare off flag', async () => {
    vi.mocked(cli.run).mockResolvedValueOnce('')

    await devMobileHandler({ enabled: false, vault: undefined }, cli)

    expect(cli.run).toHaveBeenCalledWith('dev:mobile', { off: true, vault: undefined })
  })

  it('returns the CLI output as text content', async () => {
    vi.mocked(cli.run).mockResolvedValueOnce('Mobile emulation enabled')

    const result = await devMobileHandler({ enabled: true, vault: undefined }, cli)

    expect(result).toEqual({ content: [{ type: 'text', text: 'Mobile emulation enabled' }] })
  })

  it('returns a confirmation text when the CLI prints nothing', async () => {
    vi.mocked(cli.run).mockResolvedValueOnce('')

    const result = await devMobileHandler({ enabled: false, vault: undefined }, cli)

    expect(result).toEqual({ content: [{ type: 'text', text: 'Mobile emulation disabled.' }] })
  })

  it('returns isError:true when the CLI prints an Error line', async () => {
    vi.mocked(cli.run).mockResolvedValueOnce('Error: already enabled')

    const result = await devMobileHandler({ enabled: true, vault: undefined }, cli)

    expect(result).toEqual({ isError: true, content: [{ type: 'text', text: 'Error: already enabled' }] })
  })

  it('returns isError:true when the CLI cannot be spawned', async () => {
    vi.mocked(cli.run).mockRejectedValueOnce(new Error('spawn obsidian ENOENT'))

    const result = await devMobileHandler({ enabled: true, vault: undefined }, cli)

    expect(result).toEqual({ isError: true, content: [{ type: 'text', text: 'spawn obsidian ENOENT' }] })
  })
})

describe('registerDevMobileTool', () => {
  it('registers tool with name obsidian_dev_mobile', () => {
    const server = { registerTool: vi.fn() }
    registerDevMobileTool(server as never, makeCli())
    expect(server.registerTool).toHaveBeenCalledWith('obsidian_dev_mobile', expect.objectContaining({ title: 'Dev Mobile Emulation' }), expect.any(Function))
  })

  it('requires the enabled flag', async () => {
    await expect(callRegisteredTool(registerDevMobileTool, {})).rejects.toThrow()
  })
})
