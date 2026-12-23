import { z } from 'zod'
import type { McpServer } from '@modelcontextprotocol/sdk/server/mcp.js'
import type { ObsidianCliService } from '../../services/obsidian-cli.service.js'
import { runCorePluginCommand } from '../core-plugin-command.js'

type ReloadVaultParams = {
  vault: string | undefined
}

export function reloadVaultHandler(params: ReloadVaultParams, cli: ObsidianCliService) {
  return runCorePluginCommand(cli, 'reload', params, 'Vault reloaded.')
}

export function registerReloadVaultTool(server: McpServer, cli: ObsidianCliService): void {
  server.registerTool(
    'obsidian_reload_vault',
    {
      title: 'Reload Vault',
      description:
        'Reload the vault in the running Obsidian app (app lifecycle tool, opt-in). ' +
        'Only call it when the user explicitly asks to reload the vault or the app. ' +
        'The app window restarts its plugins and panes, so any in-memory plugin state is lost.',
      inputSchema: {
        vault: z.string().optional().describe('Vault name. Uses default vault if omitted.'),
      },
    },
    (params) => reloadVaultHandler(params, cli),
  )
}
