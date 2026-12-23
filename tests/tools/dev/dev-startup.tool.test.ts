import { vi, describe, it, expect, beforeEach } from 'vitest'
import type { ObsidianCliService } from '../../../src/services/obsidian-cli.service.js'
import { devStartupHandler, registerDevStartupTool } from '../../../src/tools/dev/dev-startup.tool.js'
import { callRegisteredTool } from '../../helpers/call-registered-tool.js'

const makeCli = () => ({ run: vi.fn() }) as unknown as ObsidianCliService

const noParams = { format: undefined, vault: undefined }

describe('devStartupHandler', () => {
  let cli: ObsidianCliService

  beforeEach(() => {
    cli = makeCli()
  })

  it('calls CLI dev:startup with format and vault', async () => {
    vi.mocked(cli.run).mockResolvedValueOnce('{}')

    await devStartupHandler({ format: 'json', vault: 'MyVault' }, cli)

    expect(cli.run).toHaveBeenCalledWith('dev:startup', { format: 'json', vault: 'MyVault' })
  })

  it('returns the CLI output as text content', async () => {
    vi.mocked(cli.run).mockResolvedValueOnce('total 1.2s')

    const result = await devStartupHandler(noParams, cli)

    expect(result).toEqual({ content: [{ type: 'text', text: 'total 1.2s' }] })
  })

  it('returns a confirmation text when the CLI prints nothing', async () => {
    vi.mocked(cli.run).mockResolvedValueOnce('')

    const result = await devStartupHandler(noParams, cli)

    expect(result).toEqual({ content: [{ type: 'text', text: 'No start-up timing available.' }] })
  })

  it('returns isError:true when the CLI prints an Error line', async () => {
    vi.mocked(cli.run).mockResolvedValueOnce('Error: unavailable')

    const result = await devStartupHandler(noParams, cli)

    expect(result).toEqual({ isError: true, content: [{ type: 'text', text: 'Error: unavailable' }] })
  })

  it('returns isError:true when the CLI cannot be spawned', async () => {
    vi.mocked(cli.run).mockRejectedValueOnce(new Error('spawn obsidian ENOENT'))

    const result = await devStartupHandler(noParams, cli)

    expect(result).toEqual({ isError: true, content: [{ type: 'text', text: 'spawn obsidian ENOENT' }] })
  })
})

describe('registerDevStartupTool', () => {
  it('registers tool with name obsidian_dev_startup', () => {
    const server = { registerTool: vi.fn() }
    registerDevStartupTool(server as never, makeCli())
    expect(server.registerTool).toHaveBeenCalledWith('obsidian_dev_startup', expect.objectContaining({ title: 'Dev Start-up Time' }), expect.any(Function))
  })

  it('rejects a format outside json, text', async () => {
    await expect(callRegisteredTool(registerDevStartupTool, { format: 'csv' })).rejects.toThrow()
  })
})
