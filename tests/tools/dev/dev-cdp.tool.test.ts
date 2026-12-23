import { vi, describe, it, expect, beforeEach } from 'vitest'
import type { ObsidianCliService } from '../../../src/services/obsidian-cli.service.js'
import { devCdpHandler, registerDevCdpTool } from '../../../src/tools/dev/dev-cdp.tool.js'
import { callRegisteredTool } from '../../helpers/call-registered-tool.js'

const makeCli = () => ({ run: vi.fn() }) as unknown as ObsidianCliService

describe('devCdpHandler', () => {
  let cli: ObsidianCliService

  beforeEach(() => {
    cli = makeCli()
  })

  it('calls CLI dev:cdp with method, params and vault', async () => {
    vi.mocked(cli.run).mockResolvedValueOnce('{}')

    await devCdpHandler({ method: 'Runtime.evaluate', params: '{"expression":"1+1"}', vault: 'MyVault' }, cli)

    expect(cli.run).toHaveBeenCalledWith('dev:cdp', { method: 'Runtime.evaluate', params: '{"expression":"1+1"}', vault: 'MyVault' })
  })

  it('returns the CLI output as text content', async () => {
    vi.mocked(cli.run).mockResolvedValueOnce('{"result":{"value":2}}')

    const result = await devCdpHandler({ method: 'Runtime.evaluate', params: undefined, vault: undefined }, cli)

    expect(result).toEqual({ content: [{ type: 'text', text: '{"result":{"value":2}}' }] })
  })

  it('returns a confirmation text when the CLI prints nothing', async () => {
    vi.mocked(cli.run).mockResolvedValueOnce('')

    const result = await devCdpHandler({ method: 'Page.reload', params: undefined, vault: undefined }, cli)

    expect(result).toEqual({ content: [{ type: 'text', text: 'CDP command executed.' }] })
  })

  it('returns isError:true when the CLI prints an Error line', async () => {
    vi.mocked(cli.run).mockResolvedValueOnce("Error: 'Nope.nothing' wasn't found")

    const result = await devCdpHandler({ method: 'Nope.nothing', params: undefined, vault: undefined }, cli)

    expect(result).toEqual({ isError: true, content: [{ type: 'text', text: "Error: 'Nope.nothing' wasn't found" }] })
  })

  it('returns isError:true when the CLI cannot be spawned', async () => {
    vi.mocked(cli.run).mockRejectedValueOnce(new Error('spawn obsidian ENOENT'))

    const result = await devCdpHandler({ method: 'Runtime.evaluate', params: undefined, vault: undefined }, cli)

    expect(result).toEqual({ isError: true, content: [{ type: 'text', text: 'spawn obsidian ENOENT' }] })
  })
})

describe('registerDevCdpTool', () => {
  it('registers tool with name obsidian_dev_cdp', () => {
    const server = { registerTool: vi.fn() }
    registerDevCdpTool(server as never, makeCli())
    expect(server.registerTool).toHaveBeenCalledWith('obsidian_dev_cdp', expect.objectContaining({ title: 'Dev CDP Command' }), expect.any(Function))
  })

  it('flags the tool as sensitive in its description', () => {
    const server = { registerTool: vi.fn() }
    registerDevCdpTool(server as never, makeCli())
    expect(server.registerTool.mock.calls[0][1].description).toMatch(/^SENSITIVE:.*arbitrary/)
  })

  it.each(['', '   '])('rejects an empty or blank method (%j)', async (value) => {
    await expect(callRegisteredTool(registerDevCdpTool, { method: value })).rejects.toThrow()
  })

  it.each(['', '   '])('rejects an empty or blank params (%j)', async (value) => {
    await expect(callRegisteredTool(registerDevCdpTool, { method: 'Runtime.evaluate', params: value })).rejects.toThrow()
  })
})
