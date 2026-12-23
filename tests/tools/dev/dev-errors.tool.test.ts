import { vi, describe, it, expect, beforeEach } from 'vitest'
import type { ObsidianCliService } from '../../../src/services/obsidian-cli.service.js'
import { devErrorsHandler, registerDevErrorsTool } from '../../../src/tools/dev/dev-errors.tool.js'

const makeCli = () => ({ run: vi.fn() }) as unknown as ObsidianCliService

const noParams = { clear: undefined, vault: undefined }

describe('devErrorsHandler', () => {
  let cli: ObsidianCliService

  beforeEach(() => {
    cli = makeCli()
  })

  it('calls CLI dev:errors with the vault', async () => {
    vi.mocked(cli.run).mockResolvedValueOnce('')

    await devErrorsHandler({ ...noParams, vault: 'MyVault' }, cli)

    expect(cli.run).toHaveBeenCalledWith('dev:errors', { clear: undefined, vault: 'MyVault' })
  })

  it('sends clear as a bare flag', async () => {
    vi.mocked(cli.run).mockResolvedValueOnce('')

    await devErrorsHandler({ ...noParams, clear: true }, cli)

    expect(cli.run).toHaveBeenCalledWith('dev:errors', expect.objectContaining({ clear: true }))
  })

  it('returns the CLI output as text content', async () => {
    vi.mocked(cli.run).mockResolvedValueOnce('TypeError: x is undefined')

    const result = await devErrorsHandler(noParams, cli)

    expect(result).toEqual({ content: [{ type: 'text', text: 'TypeError: x is undefined' }] })
  })

  it('returns a confirmation text when no error was captured', async () => {
    vi.mocked(cli.run).mockResolvedValueOnce('')

    const result = await devErrorsHandler(noParams, cli)

    expect(result).toEqual({ content: [{ type: 'text', text: 'No errors captured.' }] })
  })

  it('returns isError:true when the CLI prints an Error line', async () => {
    vi.mocked(cli.run).mockResolvedValueOnce('Error: debugger not attached')

    const result = await devErrorsHandler(noParams, cli)

    expect(result).toEqual({ isError: true, content: [{ type: 'text', text: 'Error: debugger not attached' }] })
  })

  it('returns isError:true when the CLI cannot be spawned', async () => {
    vi.mocked(cli.run).mockRejectedValueOnce(new Error('spawn obsidian ENOENT'))

    const result = await devErrorsHandler(noParams, cli)

    expect(result).toEqual({ isError: true, content: [{ type: 'text', text: 'spawn obsidian ENOENT' }] })
  })
})

describe('registerDevErrorsTool', () => {
  it('registers tool with name obsidian_dev_errors', () => {
    const server = { registerTool: vi.fn() }
    registerDevErrorsTool(server as never, makeCli())
    expect(server.registerTool).toHaveBeenCalledWith('obsidian_dev_errors', expect.objectContaining({ title: 'Dev Errors' }), expect.any(Function))
  })
})
