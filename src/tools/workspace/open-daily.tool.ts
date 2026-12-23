import { z } from 'zod'
import type { McpServer } from '@modelcontextprotocol/sdk/server/mcp.js'
import type { ObsidianCliService } from '../../services/obsidian-cli.service.js'
import { runCorePluginCommand } from '../core-plugin-command.js'

type OpenDailyParams = {
  paneType: 'tab' | 'split' | 'window' | undefined
  vault: string | undefined
}

export function openDailyHandler(params: OpenDailyParams, cli: ObsidianCliService) {
  return runCorePluginCommand(cli, 'daily', params, 'Daily note opened.')
}

export function registerOpenDailyTool(server: McpServer, cli: ObsidianCliService): void {
  server.registerTool(
    'obsidian_open_daily',
    {
      title: 'Open Daily Note',
      description:
        "Open today's daily note in the Obsidian app, in a tab, a split or a window. " +
        'Use this when the user asks to open or show the daily note on screen. ' +
        'The note is created if it does not exist yet. To get its path or content, use obsidian_daily_path or obsidian_read_daily instead.',
      inputSchema: {
        paneType: z.enum(['tab', 'split', 'window']).optional().describe('Where to open the note: tab, split or window'),
        vault: z.string().optional().describe('Vault name. Uses default vault if omitted.'),
      },
    },
    (params) => openDailyHandler(params, cli),
  )
}
