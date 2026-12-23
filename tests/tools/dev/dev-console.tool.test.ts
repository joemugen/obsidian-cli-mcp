import { vi, describe, it, expect, beforeEach } from 'vitest'
import type { ObsidianCliService } from '../../../src/services/obsidian-cli.service.js'
import { devConsoleHandler, registerDevConsoleTool } from '../../../src/tools/dev/dev-console.tool.js'
import { callRegisteredTool } from '../../helpers/call-registered-tool.js'

const makeCli = () => ({ run: vi.fn() }) as unknown as ObsidianCliService

const noParams = { clear: undefined, limit: undefined, level: undefined, vault: undefined }

describe('devConsoleHandler', () => {
  let cli: ObsidianCliService

  beforeEach(() => {
    cli = makeCli()
  })

  it('calls CLI dev:console with level and limit as strings', async () => {
    vi.mocked(cli.run).mockResolvedValueOnce('')

    await devConsoleHandler({ ...noParams, level: 'error', limit: 20, vault: 'MyVault' }, cli)

    expect(cli.run).toHaveBeenCalledWith('dev:console', { clear: undefined, limit: '20', level: 'error', vault: 'MyVault' })
  })

  it('sends clear as a bare flag', async () => {
    vi.mocked(cli.run).mockResolvedValueOnce('')

    await devConsoleHandler({ ...noParams, clear: true }, cli)

    expect(cli.run).toHaveBeenCalledWith('dev:console', expect.objectContaining({ clear: true }))
  })

  it('returns the CLI output as text content', async () => {
    vi.mocked(cli.run).mockResolvedValueOnce('[error] boom')

    const result = await devConsoleHandler(noParams, cli)

    expect(result).toEqual({ content: [{ type: 'text', text: '[error] boom' }] })
  })

  it('returns a confirmation text when the console is empty', async () => {
    vi.mocked(cli.run).mockResolvedValueOnce('')

    const result = await devConsoleHandler(noParams, cli)

    expect(result).toEqual({ content: [{ type: 'text', text: 'No console messages.' }] })
  })

  it('returns isError:true when the CLI prints an Error line', async () => {
    vi.mocked(cli.run).mockResolvedValueOnce('Error: debugger not attached')

    const result = await devConsoleHandler(noParams, cli)

    expect(result).toEqual({ isError: true, content: [{ type: 'text', text: 'Error: debugger not attached' }] })
  })

  it('returns isError:true when the CLI cannot be spawned', async () => {
    vi.mocked(cli.run).mockRejectedValueOnce(new Error('spawn obsidian ENOENT'))

    const result = await devConsoleHandler(noParams, cli)

    expect(result).toEqual({ isError: true, content: [{ type: 'text', text: 'spawn obsidian ENOENT' }] })
  })
})

describe('registerDevConsoleTool', () => {
  it('registers tool with name obsidian_dev_console', () => {
    const server = { registerTool: vi.fn() }
    registerDevConsoleTool(server as never, makeCli())
    expect(server.registerTool).toHaveBeenCalledWith('obsidian_dev_console', expect.objectContaining({ title: 'Dev Console' }), expect.any(Function))
  })

  it('rejects a level outside log, warn, error, info, debug', async () => {
    await expect(callRegisteredTool(registerDevConsoleTool, { level: 'trace' })).rejects.toThrow()
  })
})
