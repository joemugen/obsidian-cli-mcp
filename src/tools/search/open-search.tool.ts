import { z } from 'zod'
import type { McpServer } from '@modelcontextprotocol/sdk/server/mcp.js'
import type { ObsidianCliService } from '../../services/obsidian-cli.service.js'
import { runCorePluginCommand } from '../core-plugin-command.js'

type OpenSearchParams = {
  query: string | undefined
  vault: string | undefined
}

export function openSearchHandler(params: OpenSearchParams, cli: ObsidianCliService) {
  return runCorePluginCommand(cli, 'search:open', params, 'Search view opened.')
}

export function registerOpenSearchTool(server: McpServer, cli: ObsidianCliService): void {
  server.registerTool(
    'obsidian_open_search',
    {
      title: 'Open Search',
      description:
        'Open the search view of the Obsidian app, optionally with an initial query. ' +
        'Use this when the user asks to show the search results on screen. ' +
        'It changes what the user sees; to get the results as text, use obsidian_search instead.',
      inputSchema: {
        query: z.string().optional().describe('Initial search query'),
        vault: z.string().optional().describe('Vault name. Uses default vault if omitted.'),
      },
    },
    (params) => openSearchHandler(params, cli),
  )
}
