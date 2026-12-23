import { z } from 'zod'
import type { McpServer } from '@modelcontextprotocol/sdk/server/mcp.js'
import type { ObsidianCliService } from '../../services/obsidian-cli.service.js'
import { runCorePluginCommand } from '../core-plugin-command.js'
import { onOffFlag } from '../on-off-flag.js'

type PluginsRestrictParams = {
  enabled: boolean | undefined
  vault: string | undefined
}

function emptyOutputText(enabled: boolean | undefined): string {
  if (enabled === undefined) return 'Restricted mode checked: the CLI printed nothing.'
  return enabled ? 'Restricted mode enabled.' : 'Restricted mode disabled.'
}

export function pluginsRestrictHandler({ enabled, vault }: PluginsRestrictParams, cli: ObsidianCliService) {
  return runCorePluginCommand(
    cli,
    'plugins:restrict',
    { ...(enabled === undefined ? {} : onOffFlag(enabled)), vault },
    emptyOutputText(enabled),
  )
}

export function registerPluginsRestrictTool(server: McpServer, cli: ObsidianCliService): void {
  server.registerTool(
    'obsidian_plugins_restrict',
    {
      title: 'Restricted Mode',
      description:
        'Check, enable or disable restricted mode, which turns the community plugins off (app lifecycle tool, opt-in). ' +
        'Omit enabled to only check the current mode. ' +
        'Only change it when the user explicitly asks: enabling it stops every community plugin in the running app, and disabling it lets community plugins run.',
      inputSchema: {
        enabled: z.boolean().optional().describe('true enables restricted mode, false disables it, omitted only checks it'),
        vault: z.string().optional().describe('Vault name. Uses default vault if omitted.'),
      },
    },
    (params) => pluginsRestrictHandler(params, cli),
  )
}
