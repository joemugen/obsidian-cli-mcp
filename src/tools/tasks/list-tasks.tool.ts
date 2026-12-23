import { z } from 'zod'
import type { McpServer } from '@modelcontextprotocol/sdk/server/mcp.js'
import type { ObsidianCliService } from '../../services/obsidian-cli.service.js'

type ListTasksParams = {
  file: string | undefined
  path: string | undefined
  done: boolean | undefined
  todo: boolean | undefined
  status: string | undefined
  verbose: boolean | undefined
  total: boolean | undefined
  active: boolean | undefined
  daily: boolean | undefined
  format: 'json' | 'tsv' | 'csv' | undefined
  vault: string | undefined
}

export async function listTasksHandler(params: ListTasksParams, cli: ObsidianCliService) {
  try {
    const output = await cli.run('tasks', params)
    return { content: [{ type: 'text' as const, text: output }] }
  } catch (error) {
    return { isError: true, content: [{ type: 'text' as const, text: (error as Error).message }] }
  }
}

export function registerListTasksTool(server: McpServer, cli: ObsidianCliService): void {
  server.registerTool(
    'obsidian_list_tasks',
    {
      title: 'List Tasks',
      description:
        'List tasks in the vault, optionally filtered by file, completion or custom status character. Scope it to the active file or the daily note, group results by file with line numbers (verbose), return only the count (total), or choose json, tsv or csv output. Use this when the user asks what is left to do, which tasks are in progress, or before obsidian_set_task to find the file and line of a task.',
      inputSchema: {
        file: z.string().optional().describe('Filter by note name'),
        path: z.string().optional().describe('Filter by exact file path'),
        done: z.boolean().optional().describe('Show only completed tasks'),
        todo: z.boolean().optional().describe('Show only incomplete tasks'),
        status: z.string().length(1).optional().describe('Filter by status character (e.g. "/" for in progress, "-" for cancelled)'),
        verbose: z.boolean().optional().describe('Group tasks by file and show line numbers'),
        total: z.boolean().optional().describe('Return only the task count'),
        active: z.boolean().optional().describe('Show tasks of the active file'),
        daily: z.boolean().optional().describe("Show tasks of today's daily note"),
        format: z.enum(['json', 'tsv', 'csv']).optional().describe('Output format. Plain text if omitted.'),
        vault: z.string().optional().describe('Vault name. Uses default vault if omitted.'),
      },
    },
    (params) => listTasksHandler(params, cli),
  )
}
