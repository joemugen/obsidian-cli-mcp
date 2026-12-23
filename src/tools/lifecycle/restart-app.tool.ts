import { z } from 'zod'
import type { McpServer } from '@modelcontextprotocol/sdk/server/mcp.js'
import type { ObsidianCliService } from '../../services/obsidian-cli.service.js'
import { runCorePluginCommand } from '../core-plugin-command.js'

type RestartAppParams = {
  vault: string | undefined
}

export function restartAppHandler(params: RestartAppParams, cli: ObsidianCliService) {
  return runCorePluginCommand(cli, 'restart', params, 'App restart requested.')
}

export function registerRestartAppTool(server: McpServer, cli: ObsidianCliService): void {
  server.registerTool(
    'obsidian_restart_app',
    {
      title: 'Restart App',
      description:
        'Restart the whole Obsidian app (app lifecycle tool, opt-in). ' +
        'Only call it when the user explicitly asks to restart Obsidian, never to work around another tool. ' +
        'Every window closes and the app is unreachable until it is back, so the other Obsidian tools can fail in the meantime. ' +
        'To refresh only the vault, use obsidian_reload_vault.',
      inputSchema: {
        vault: z.string().optional().describe('Vault name. Uses default vault if omitted.'),
      },
    },
    (params) => restartAppHandler(params, cli),
  )
}
