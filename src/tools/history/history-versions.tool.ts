import { z } from 'zod'
import type { McpServer } from '@modelcontextprotocol/sdk/server/mcp.js'
import type { ObsidianCliService } from '../../services/obsidian-cli.service.js'

type HistoryVersionsParams = {
  file: string | undefined
  path: string | undefined
  vault: string | undefined
}

export async function historyVersionsHandler(params: HistoryVersionsParams, cli: ObsidianCliService) {
  try {
    const output = await cli.run('history', params)
    return { content: [{ type: 'text' as const, text: output }] }
  } catch (error) {
    return { isError: true, content: [{ type: 'text' as const, text: (error as Error).message }] }
  }
}

export function registerHistoryVersionsTool(server: McpServer, cli: ObsidianCliService): void {
  server.registerTool(
    'obsidian_history_versions',
    {
      title: 'History Versions',
      description:
        'List the versions of a single note kept by the File Recovery plugin. Returns the note path, then one line per version: version number, date and size, where 1 is the most recent. Use this when the user wants to see the available versions of a note, or before obsidian_history_read or obsidian_history_restore to find the version number to pass.',
      inputSchema: {
        file: z.string().optional().describe('Note name (fuzzy match, like wikilinks)'),
        path: z.string().optional().describe('Exact file path (e.g. folder/note.md)'),
        vault: z.string().optional().describe('Vault name. Uses default vault if omitted.'),
      },
    },
    (params) => historyVersionsHandler(params, cli),
  )
}
