import { z } from 'zod'
import type { McpServer } from '@modelcontextprotocol/sdk/server/mcp.js'
import type { ObsidianCliService } from '../../services/obsidian-cli.service.js'
import { runCorePluginCommand } from '../core-plugin-command.js'

type OpenTabParams = {
  group: string | undefined
  file: string | undefined
  view: string | undefined
  vault: string | undefined
}

export function openTabHandler(params: OpenTabParams, cli: ObsidianCliService) {
  return runCorePluginCommand(cli, 'tab:open', params, 'Tab opened.')
}

export function registerOpenTabTool(server: McpServer, cli: ObsidianCliService): void {
  server.registerTool(
    'obsidian_open_tab',
    {
      title: 'Open Tab',
      description:
        'Open a new tab in the Obsidian app, optionally in a tab group, with a file or a view type. ' +
        'Use this when the user asks to open a new tab. ' +
        'It changes the layout the user sees; use obsidian_list_tabs to list the open tabs and their group IDs.',
      inputSchema: {
        group: z.string().optional().describe('Tab group ID'),
        file: z.string().optional().describe('File to open (path)'),
        view: z.string().optional().describe('View type to open'),
        vault: z.string().optional().describe('Vault name. Uses default vault if omitted.'),
      },
    },
    (params) => openTabHandler(params, cli),
  )
}
