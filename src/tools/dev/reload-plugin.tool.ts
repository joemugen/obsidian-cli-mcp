import { z } from 'zod'
import type { McpServer } from '@modelcontextprotocol/sdk/server/mcp.js'
import type { ObsidianCliService } from '../../services/obsidian-cli.service.js'
import { runCorePluginCommand } from '../core-plugin-command.js'

type ReloadPluginParams = {
  id: string
  vault: string | undefined
}

export function reloadPluginHandler(params: ReloadPluginParams, cli: ObsidianCliService) {
  return runCorePluginCommand(cli, 'plugin:reload', params, 'Plugin reloaded.')
}

export function registerReloadPluginTool(server: McpServer, cli: ObsidianCliService): void {
  server.registerTool(
    'obsidian_reload_plugin',
    {
      title: 'Reload Plugin',
      description:
        'Reload a plugin in the running Obsidian app (developer tool, opt-in). ' +
        'Use this when the user is developing a plugin and wants to pick up a new build without restarting Obsidian. ' +
        'The plugin code runs again, and its in-memory state is lost.',
      inputSchema: {
        id: z.string().trim().min(1).describe('Plugin ID (required)'),
        vault: z.string().optional().describe('Vault name. Uses default vault if omitted.'),
      },
    },
    (params) => reloadPluginHandler(params, cli),
  )
}
