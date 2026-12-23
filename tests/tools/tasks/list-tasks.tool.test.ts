import { vi, describe, it, expect, beforeEach } from 'vitest'
import type { ObsidianCliService } from '../../../src/services/obsidian-cli.service.js'
import { listTasksHandler, registerListTasksTool } from '../../../src/tools/tasks/list-tasks.tool.js'

const makeCli = () => ({ run: vi.fn() }) as unknown as ObsidianCliService

const noParams = {
  file: undefined,
  path: undefined,
  done: undefined,
  todo: undefined,
  status: undefined,
  verbose: undefined,
  total: undefined,
  active: undefined,
  daily: undefined,
  format: undefined,
  vault: undefined,
}

describe('listTasksHandler', () => {
  let cli: ObsidianCliService

  beforeEach(() => { cli = makeCli() })

  it('calls CLI tasks command', async () => {
    vi.mocked(cli.run).mockResolvedValueOnce('- [ ] Write tests')
    await listTasksHandler(noParams, cli)
    expect(cli.run).toHaveBeenCalledWith('tasks', noParams)
  })

  it('passes todo filter when provided', async () => {
    vi.mocked(cli.run).mockResolvedValueOnce('- [ ] task')
    await listTasksHandler({ ...noParams, todo: true }, cli)
    expect(cli.run).toHaveBeenCalledWith('tasks', expect.objectContaining({ todo: true }))
  })

  it('passes a status character filter', async () => {
    vi.mocked(cli.run).mockResolvedValueOnce('- [/] task')
    await listTasksHandler({ ...noParams, status: '/' }, cli)
    expect(cli.run).toHaveBeenCalledWith('tasks', expect.objectContaining({ status: '/' }))
  })

  it('passes verbose and total', async () => {
    vi.mocked(cli.run).mockResolvedValueOnce('3')
    await listTasksHandler({ ...noParams, verbose: true, total: true }, cli)
    expect(cli.run).toHaveBeenCalledWith('tasks', expect.objectContaining({ verbose: true, total: true }))
  })

  it('passes active and daily scopes', async () => {
    vi.mocked(cli.run).mockResolvedValueOnce('- [ ] task')
    await listTasksHandler({ ...noParams, active: true, daily: true }, cli)
    expect(cli.run).toHaveBeenCalledWith('tasks', expect.objectContaining({ active: true, daily: true }))
  })

  it.each(['json', 'tsv', 'csv'] as const)('passes output format %s', async (format) => {
    vi.mocked(cli.run).mockResolvedValueOnce('[]')
    await listTasksHandler({ ...noParams, format }, cli)
    expect(cli.run).toHaveBeenCalledWith('tasks', expect.objectContaining({ format }))
  })

  it('returns CLI output as text content', async () => {
    vi.mocked(cli.run).mockResolvedValueOnce('- [ ] Write tests')
    const result = await listTasksHandler(noParams, cli)
    expect(result).toEqual({ content: [{ type: 'text', text: '- [ ] Write tests' }] })
  })

  it('returns isError:true when CLI throws', async () => {
    vi.mocked(cli.run).mockRejectedValueOnce(new Error('error'))
    const result = await listTasksHandler(noParams, cli)
    expect(result.isError).toBe(true)
  })
})

describe('registerListTasksTool', () => {
  it('registers tool with name obsidian_list_tasks', () => {
    const server = { registerTool: vi.fn() }
    registerListTasksTool(server as never, makeCli())
    expect(server.registerTool).toHaveBeenCalledWith('obsidian_list_tasks', expect.objectContaining({ title: 'List Tasks' }), expect.any(Function))
  })

  it('advertises every filter in the input schema', () => {
    const server = { registerTool: vi.fn() }
    registerListTasksTool(server as never, makeCli())
    const { inputSchema } = server.registerTool.mock.calls[0]![1] as { inputSchema: Record<string, unknown> }
    expect(Object.keys(inputSchema).sort()).toEqual(
      ['active', 'daily', 'done', 'file', 'format', 'path', 'status', 'todo', 'total', 'vault', 'verbose'],
    )
  })

  it('rejects an output format the CLI does not support', () => {
    const server = { registerTool: vi.fn() }
    registerListTasksTool(server as never, makeCli())
    const { inputSchema } = server.registerTool.mock.calls[0]![1] as { inputSchema: { format: { safeParse: (v: unknown) => { success: boolean } } } }
    expect(inputSchema.format.safeParse('xml').success).toBe(false)
  })
})
