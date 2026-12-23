import { vi, describe, it, expect, beforeEach } from 'vitest'
import type { ObsidianCliService } from '../../../src/services/obsidian-cli.service.js'
import { openRandomHandler, registerOpenRandomTool } from '../../../src/tools/workspace/open-random.tool.js'
import { callRegisteredTool } from '../../helpers/call-registered-tool.js'

const makeCli = () => ({ run: vi.fn() }) as unknown as ObsidianCliService

describe('openRandomHandler', () => {
  let cli: ObsidianCliService

  beforeEach(() => {
    cli = makeCli()
  })

  it('calls CLI random with folder, newtab and vault', async () => {
    vi.mocked(cli.run).mockResolvedValueOnce('')

    await openRandomHandler({ folder: 'Projects', newtab: true, vault: 'MyVault' }, cli)

    expect(cli.run).toHaveBeenCalledWith('random', { folder: 'Projects', newtab: true, vault: 'MyVault' })
  })

  it('returns the CLI output as text content', async () => {
    vi.mocked(cli.run).mockResolvedValueOnce('Opened: Projects/idea.md')

    const result = await openRandomHandler({ folder: undefined, newtab: undefined, vault: undefined }, cli)

    expect(result).toEqual({ content: [{ type: 'text', text: 'Opened: Projects/idea.md' }] })
  })

  it('returns a confirmation text when the CLI prints nothing', async () => {
    vi.mocked(cli.run).mockResolvedValueOnce('')

    const result = await openRandomHandler({ folder: undefined, newtab: undefined, vault: undefined }, cli)

    expect(result).toEqual({ content: [{ type: 'text', text: 'Random note opened.' }] })
  })

  it('returns isError:true when the CLI prints an Error line', async () => {
    vi.mocked(cli.run).mockResolvedValueOnce('Error: Command "random" not found')

    const result = await openRandomHandler({ folder: undefined, newtab: undefined, vault: undefined }, cli)

    expect(result).toEqual({ isError: true, content: [{ type: 'text', text: 'Error: Command "random" not found' }] })
  })

  it('returns isError:true when the CLI cannot be spawned', async () => {
    vi.mocked(cli.run).mockRejectedValueOnce(new Error('spawn obsidian ENOENT'))

    const result = await openRandomHandler({ folder: undefined, newtab: undefined, vault: undefined }, cli)

    expect(result).toEqual({ isError: true, content: [{ type: 'text', text: 'spawn obsidian ENOENT' }] })
  })
})

describe('registerOpenRandomTool', () => {
  it('registers tool with name obsidian_open_random', () => {
    const server = { registerTool: vi.fn() }
    registerOpenRandomTool(server as never, makeCli())
    expect(server.registerTool).toHaveBeenCalledWith('obsidian_open_random', expect.objectContaining({ title: 'Open Random Note' }), expect.any(Function))
  })

  it('sends newtab to the CLI when set', async () => {
    const cli = await callRegisteredTool(registerOpenRandomTool, { newtab: true })

    expect(cli.run).toHaveBeenCalledWith('random', { newtab: true })
  })
})
