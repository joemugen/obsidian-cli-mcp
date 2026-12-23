import { z } from 'zod'
import type { McpServer } from '@modelcontextprotocol/sdk/server/mcp.js'
import type { ObsidianCliService } from '../../services/obsidian-cli.service.js'

const setTaskInputShape = {
  ref: z.string().optional().describe('Task reference as path:line (e.g. Notes/todo.md:12). Alternative to file/path + line.'),
  file: z.string().optional().describe('Note name (fuzzy match, like wikilinks)'),
  path: z.string().optional().describe('Exact file path (e.g. folder/note.md)'),
  line: z.string().optional().describe('Line number of the task, used with file, path or daily'),
  toggle: z.boolean().optional().describe('Toggle the task between done and todo'),
  done: z.boolean().optional().describe('Mark the task as done'),
  todo: z.boolean().optional().describe('Mark the task as todo'),
  status: z.string().length(1).optional().describe('Set a custom status character (e.g. "/" for in progress, "-" for cancelled)'),
  daily: z.boolean().optional().describe("Target today's daily note instead of file/path"),
  vault: z.string().optional().describe('Vault name. Uses default vault if omitted.'),
}

export const setTaskSchema = z.object(setTaskInputShape).refine(
  ({ toggle, done, todo, status }) => [toggle === true, done === true, todo === true, status !== undefined].filter(Boolean).length === 1,
  { message: 'Provide exactly one of toggle, done, todo or status.' },
)

type SetTaskParams = z.input<typeof setTaskSchema>

export async function setTaskHandler(params: SetTaskParams, cli: ObsidianCliService) {
  const validation = setTaskSchema.safeParse(params)
  if (!validation.success) {
    return { isError: true, content: [{ type: 'text' as const, text: validation.error.issues[0]!.message }] }
  }

  try {
    const output = await cli.run('task', params)
    return { content: [{ type: 'text' as const, text: output || 'Task updated.' }] }
  } catch (error) {
    return { isError: true, content: [{ type: 'text' as const, text: (error as Error).message }] }
  }
}

export function registerSetTaskTool(server: McpServer, cli: ObsidianCliService): void {
  server.registerTool(
    'obsidian_set_task',
    {
      title: 'Set Task',
      description:
        'Change the state of a single task (checkbox) in a note. Address the task with ref=path:line, or with file/path plus line, or with daily plus line for the daily note. Provide exactly one of toggle (flip done/todo), done, todo, or status (any single status character such as "/" or "-"). Use this when the user wants to check off, reopen, toggle or set a custom status on a task; use obsidian_list_tasks first to find its file and line.',
      inputSchema: setTaskInputShape,
    },
    (params) => setTaskHandler(params, cli),
  )
}
