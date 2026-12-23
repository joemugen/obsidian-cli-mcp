import { vi, describe, it, expect, beforeEach } from 'vitest'
import type { ObsidianCliService } from '../../../src/services/obsidian-cli.service.js'
import { setTaskHandler, setTaskSchema, registerSetTaskTool } from '../../../src/tools/tasks/set-task.tool.js'

const makeCli = () => ({ run: vi.fn() }) as unknown as ObsidianCliService

const noParams = {
  ref: undefined,
  file: undefined,
  path: undefined,
  line: undefined,
  toggle: undefined,
  done: undefined,
  todo: undefined,
  status: undefined,
  daily: undefined,
  vault: undefined,
}

describe('setTaskHandler', () => {
  let cli: ObsidianCliService

  beforeEach(() => { cli = makeCli() })

  it('calls CLI task command with the task reference and toggle', async () => {
    vi.mocked(cli.run).mockResolvedValueOnce('toggled')

    await setTaskHandler({ ...noParams, ref: 'Notes/todo.md:12', toggle: true }, cli)

    expect(cli.run).toHaveBeenCalledWith('task', { ...noParams, ref: 'Notes/todo.md:12', toggle: true })
  })

  it('passes file, line and done', async () => {
    vi.mocked(cli.run).mockResolvedValueOnce('done')

    await setTaskHandler({ ...noParams, file: 'My Note', line: '5', done: true }, cli)

    expect(cli.run).toHaveBeenCalledWith('task', expect.objectContaining({ file: 'My Note', line: '5', done: true }))
  })

  it('passes path, line, todo and vault', async () => {
    vi.mocked(cli.run).mockResolvedValueOnce('todo')

    await setTaskHandler({ ...noParams, path: 'folder/note.md', line: '3', todo: true, vault: 'Work' }, cli)

    expect(cli.run).toHaveBeenCalledWith('task', expect.objectContaining({ path: 'folder/note.md', line: '3', todo: true, vault: 'Work' }))
  })

  it('passes a custom status character on the daily note', async () => {
    vi.mocked(cli.run).mockResolvedValueOnce('status set')

    await setTaskHandler({ ...noParams, line: '2', status: '/', daily: true }, cli)

    expect(cli.run).toHaveBeenCalledWith('task', expect.objectContaining({ line: '2', status: '/', daily: true }))
  })

  it('returns CLI output as text content', async () => {
    vi.mocked(cli.run).mockResolvedValueOnce('- [x] Write tests')

    const result = await setTaskHandler({ ...noParams, ref: 'a.md:1', done: true }, cli)

    expect(result).toEqual({ content: [{ type: 'text', text: '- [x] Write tests' }] })
  })

  it('returns a confirmation when the CLI prints nothing', async () => {
    vi.mocked(cli.run).mockResolvedValueOnce('')

    const result = await setTaskHandler({ ...noParams, ref: 'a.md:1', toggle: true }, cli)

    expect(result).toEqual({ content: [{ type: 'text', text: 'Task updated.' }] })
  })

  it('returns isError:true when CLI throws', async () => {
    vi.mocked(cli.run).mockRejectedValueOnce(new Error('Line not found'))

    const result = await setTaskHandler({ ...noParams, ref: 'a.md:99', toggle: true }, cli)

    expect(result).toEqual({ isError: true, content: [{ type: 'text', text: 'Line not found' }] })
  })

  it('returns isError:true without calling the CLI when no mode is given', async () => {
    const result = await setTaskHandler({ ...noParams, ref: 'a.md:1' }, cli)

    expect(result.isError).toBe(true)
    expect(cli.run).not.toHaveBeenCalled()
  })

  it('returns isError:true without calling the CLI when several modes are given', async () => {
    const result = await setTaskHandler({ ...noParams, ref: 'a.md:1', done: true, todo: true }, cli)

    expect(result.isError).toBe(true)
    expect(cli.run).not.toHaveBeenCalled()
  })
})

describe('setTaskSchema', () => {
  const parse = (params: Record<string, unknown>) => setTaskSchema.safeParse(params).success

  it.each([
    ['toggle', { toggle: true }],
    ['done', { done: true }],
    ['todo', { todo: true }],
    ['status', { status: 'x' }],
  ])('accepts exactly one mode: %s', (_mode, params) => {
    expect(parse({ ref: 'a.md:1', ...params })).toBe(true)
  })

  it('rejects zero modes', () => {
    expect(parse({ ref: 'a.md:1' })).toBe(false)
  })

  it.each([
    ['toggle + done', { toggle: true, done: true }],
    ['done + todo', { done: true, todo: true }],
    ['todo + status', { todo: true, status: 'x' }],
    ['toggle + status', { toggle: true, status: '/' }],
    ['all four', { toggle: true, done: true, todo: true, status: 'x' }],
  ])('rejects several modes: %s', (_modes, params) => {
    expect(parse({ ref: 'a.md:1', ...params })).toBe(false)
  })

  it('rejects a status longer than one character', () => {
    expect(parse({ ref: 'a.md:1', status: 'xx' })).toBe(false)
  })
})

describe('registerSetTaskTool', () => {
  it('registers tool with name obsidian_set_task', () => {
    const server = { registerTool: vi.fn() }
    registerSetTaskTool(server as never, makeCli())
    expect(server.registerTool).toHaveBeenCalledWith('obsidian_set_task', expect.objectContaining({ title: 'Set Task' }), expect.any(Function))
  })

  it('advertises every parameter in the input schema', () => {
    const server = { registerTool: vi.fn() }
    registerSetTaskTool(server as never, makeCli())
    const { inputSchema } = server.registerTool.mock.calls[0]![1] as { inputSchema: Record<string, unknown> }
    expect(Object.keys(inputSchema).sort()).toEqual(
      ['daily', 'done', 'file', 'line', 'path', 'ref', 'status', 'todo', 'toggle', 'vault'],
    )
  })
})
