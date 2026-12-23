import { vi, describe, it, expect, beforeEach } from 'vitest'
import type { ObsidianCliService } from '../../../src/services/obsidian-cli.service.js'
import { openFileHandler, registerOpenFileTool } from '../../../src/tools/workspace/open-file.tool.js'
import { callRegisteredTool } from '../../helpers/call-registered-tool.js'

const makeCli = () => ({ run: vi.fn() }) as unknown as ObsidianCliService

describe('openFileHandler', () => {
  let cli: ObsidianCliService

  beforeEach(() => {
    cli = makeCli()
  })

  it('calls CLI open with file, path, newtab and vault', async () => {
    vi.mocked(cli.run).mockResolvedValueOnce('')

    await openFileHandler({ file: 'Recipe', path: 'food/recipe.md', newtab: true, vault: 'MyVault' }, cli)

    expect(cli.run).toHaveBeenCalledWith('open', { file: 'Recipe', path: 'food/recipe.md', newtab: true, vault: 'MyVault' })
  })

  it('returns the CLI output as text content', async () => {
    vi.mocked(cli.run).mockResolvedValueOnce('Opened: food/recipe.md')

    const result = await openFileHandler({ file: 'Recipe', path: undefined, newtab: undefined, vault: undefined }, cli)

    expect(result).toEqual({ content: [{ type: 'text', text: 'Opened: food/recipe.md' }] })
  })

  it('returns a confirmation text when the CLI prints nothing', async () => {
    vi.mocked(cli.run).mockResolvedValueOnce('')

    const result = await openFileHandler({ file: 'Recipe', path: undefined, newtab: undefined, vault: undefined }, cli)

    expect(result).toEqual({ content: [{ type: 'text', text: 'File opened.' }] })
  })

  it('returns isError:true when the CLI prints an Error line', async () => {
    vi.mocked(cli.run).mockResolvedValueOnce('Error: File "Nope" not found')

    const result = await openFileHandler({ file: 'Nope', path: undefined, newtab: undefined, vault: undefined }, cli)

    expect(result).toEqual({ isError: true, content: [{ type: 'text', text: 'Error: File "Nope" not found' }] })
  })

  it('returns isError:true when the CLI cannot be spawned', async () => {
    vi.mocked(cli.run).mockRejectedValueOnce(new Error('spawn obsidian ENOENT'))

    const result = await openFileHandler({ file: 'Recipe', path: undefined, newtab: undefined, vault: undefined }, cli)

    expect(result).toEqual({ isError: true, content: [{ type: 'text', text: 'spawn obsidian ENOENT' }] })
  })
})

describe('registerOpenFileTool', () => {
  it('registers tool with name obsidian_open_file', () => {
    const server = { registerTool: vi.fn() }
    registerOpenFileTool(server as never, makeCli())
    expect(server.registerTool).toHaveBeenCalledWith('obsidian_open_file', expect.objectContaining({ title: 'Open File' }), expect.any(Function))
  })

  it('sends newtab to the CLI when set', async () => {
    const cli = await callRegisteredTool(registerOpenFileTool, { file: 'Recipe', newtab: true })

    expect(cli.run).toHaveBeenCalledWith('open', { file: 'Recipe', newtab: true })
  })
})
