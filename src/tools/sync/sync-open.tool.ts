import { z } from 'zod'
import type { McpServer } from '@modelcontextprotocol/sdk/server/mcp.js'
import type { ObsidianCliService } from '../../services/obsidian-cli.service.js'
import { runCorePluginCommand } from '../core-plugin-command.js'

type SyncOpenParams = {
  file: string | undefined
  path: string | undefined
  vault: string | undefined
}

export function syncOpenHandler(params: SyncOpenParams, cli: ObsidianCliService) {
  return runCorePluginCommand(cli, 'sync:open', params, 'Sync history opened.')
}

export function registerSyncOpenTool(server: McpServer, cli: ObsidianCliService): void {
  server.registerTool(
    'obsidian_sync_open',
    {
      title: 'Sync Open',
      description:
        'Open the Obsidian Sync version history of a note in the Obsidian app (requires Obsidian Sync). ' +
        'Use this when the user asks to see the sync history of a note on screen. ' +
        'It changes what the user sees; to get the versions as text, use obsidian_sync_history instead.',
      inputSchema: {
        file: z.string().optional().describe('File name (resolved like a wikilink)'),
        path: z.string().optional().describe('Exact file path (e.g. folder/note.md)'),
        vault: z.string().optional().describe('Vault name. Uses default vault if omitted.'),
      },
    },
    (params) => syncOpenHandler(params, cli),
  )
}
