import { z } from 'zod'
import type { McpServer } from '@modelcontextprotocol/sdk/server/mcp.js'
import type { ObsidianCliService } from '../../services/obsidian-cli.service.js'
import { runCorePluginCommand } from '../core-plugin-command.js'
import { onOffFlag } from '../on-off-flag.js'

type DevDebugParams = {
  enabled: boolean
  vault: string | undefined
}

export function devDebugHandler({ enabled, vault }: DevDebugParams, cli: ObsidianCliService) {
  return runCorePluginCommand(cli, 'dev:debug', { ...onOffFlag(enabled), vault }, enabled ? 'Debugger attached.' : 'Debugger detached.')
}

export function registerDevDebugTool(server: McpServer, cli: ObsidianCliService): void {
  server.registerTool(
    'obsidian_dev_debug',
    {
      title: 'Dev Debugger',
      description:
        'Attach or detach the Chrome DevTools Protocol debugger of the Obsidian app (developer tool, opt-in). ' +
        'Use this when the user asks to attach or detach the debugger. ' +
        'Changes the state of the running app: detach it when the session is over.',
      inputSchema: {
        enabled: z.boolean().describe('true attaches the debugger, false detaches it'),
        vault: z.string().optional().describe('Vault name. Uses default vault if omitted.'),
      },
    },
    (params) => devDebugHandler(params, cli),
  )
}
