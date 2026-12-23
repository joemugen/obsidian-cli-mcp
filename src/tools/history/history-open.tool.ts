import { z } from 'zod'
import type { McpServer } from '@modelcontextprotocol/sdk/server/mcp.js'
import type { ObsidianCliService } from '../../services/obsidian-cli.service.js'
import { runCorePluginCommand } from '../core-plugin-command.js'

type HistoryOpenParams = {
  file: string | undefined
  path: string | undefined
  vault: string | undefined
}

export function historyOpenHandler(params: HistoryOpenParams, cli: ObsidianCliService) {
  return runCorePluginCommand(cli, 'history:open', params, 'File recovery opened.')
}

export function registerHistoryOpenTool(server: McpServer, cli: ObsidianCliService): void {
  server.registerTool(
    'obsidian_history_open',
    {
      title: 'History Open',
      description:
        'Open the File Recovery view of a note in the Obsidian app (requires the File Recovery plugin). ' +
        'Use this when the user asks to see the version history of a note on screen. ' +
        'It changes what the user sees; to get the versions as text, use obsidian_history_versions instead.',
      inputSchema: {
        file: z.string().optional().describe('File name (resolved like a wikilink)'),
        path: z.string().optional().describe('Exact file path (e.g. folder/note.md)'),
        vault: z.string().optional().describe('Vault name. Uses default vault if omitted.'),
      },
    },
    (params) => historyOpenHandler(params, cli),
  )
}
