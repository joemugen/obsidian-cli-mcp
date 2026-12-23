import { vi, describe, it, expect, beforeEach } from 'vitest'
import type { ObsidianCliService } from '../../../src/services/obsidian-cli.service.js'
import { historyVersionsHandler, registerHistoryVersionsTool } from '../../../src/tools/history/history-versions.tool.js'

const makeCli = () => ({ run: vi.fn() }) as unknown as ObsidianCliService

describe('historyVersionsHandler', () => {
  let cli: ObsidianCliService

  beforeEach(() => { cli = makeCli() })

  it('calls CLI history command', async () => {
    vi.mocked(cli.run).mockResolvedValueOnce('1\n2\n3')

    await historyVersionsHandler({ file: 'My Note', path: undefined, vault: undefined }, cli)

    expect(cli.run).toHaveBeenCalledWith('history', { file: 'My Note', path: undefined, vault: undefined })
  })

  it('passes path and vault when provided', async () => {
    vi.mocked(cli.run).mockResolvedValueOnce('1')

    await historyVersionsHandler({ file: undefined, path: 'folder/note.md', vault: 'Work' }, cli)

    expect(cli.run).toHaveBeenCalledWith('history', { file: undefined, path: 'folder/note.md', vault: 'Work' })
  })

  it('returns CLI output as text content', async () => {
    vi.mocked(cli.run).mockResolvedValueOnce('1\n2\n3')

    const result = await historyVersionsHandler({ file: 'My Note', path: undefined, vault: undefined }, cli)

    expect(result).toEqual({ content: [{ type: 'text', text: '1\n2\n3' }] })
  })

  it('returns isError:true when CLI throws', async () => {
    vi.mocked(cli.run).mockRejectedValueOnce(new Error('No history for file'))

    const result = await historyVersionsHandler({ file: 'My Note', path: undefined, vault: undefined }, cli)

    expect(result).toEqual({ isError: true, content: [{ type: 'text', text: 'No history for file' }] })
  })
})

describe('registerHistoryVersionsTool', () => {
  it('registers tool with name obsidian_history_versions', () => {
    const server = { registerTool: vi.fn() }
    registerHistoryVersionsTool(server as never, makeCli())
    expect(server.registerTool).toHaveBeenCalledWith('obsidian_history_versions', expect.objectContaining({ title: 'History Versions' }), expect.any(Function))
  })

  it('describes the output format and which version is the most recent', () => {
    const server = { registerTool: vi.fn() }
    registerHistoryVersionsTool(server as never, makeCli())
    expect(server.registerTool).toHaveBeenCalledWith(
      'obsidian_history_versions',
      expect.objectContaining({ description: expect.stringMatching(/version number.*date.*size.*1.*most recent/s) }),
      expect.any(Function),
    )
  })
})
