import { z } from 'zod'
import type { McpServer } from '@modelcontextprotocol/sdk/server/mcp.js'
import type { ObsidianCliService } from '../../services/obsidian-cli.service.js'

type ListTagsParams = {
  file: string | undefined
  path: string | undefined
  total?: boolean
  counts?: boolean
  active?: boolean
  sort?: 'count'
  format?: 'json' | 'tsv' | 'csv'
  vault: string | undefined
}

export async function listTagsHandler(params: ListTagsParams, cli: ObsidianCliService) {
  try {
    const output = await cli.run('tags', params)
    return { content: [{ type: 'text' as const, text: output }] }
  } catch (error) {
    return { isError: true, content: [{ type: 'text' as const, text: (error as Error).message }] }
  }
}

export function registerListTagsTool(server: McpServer, cli: ObsidianCliService): void {
  server.registerTool(
    'obsidian_list_tags',
    {
      title: 'List Tags',
      description: 'List all tags in the vault or in a specific note',
      inputSchema: {
        file: z.string().optional().describe('Note name to scope tags to'),
        path: z.string().optional().describe('Exact file path to scope tags to'),
        total: z.boolean().optional().describe('Return only the number of tags'),
        counts: z.boolean().optional().describe('Include occurrence counts'),
        active: z.boolean().optional().describe('Show tags for the active file'),
        sort: z.enum(['count']).optional().describe('Sort by occurrence count (default: sorted by name)'),
        format: z.enum(['json', 'tsv', 'csv']).optional().describe('Output format (default: tsv)'),
        vault: z.string().optional().describe('Vault name. Uses default vault if omitted.'),
      },
    },
    (params) => listTagsHandler(params, cli),
  )
}
