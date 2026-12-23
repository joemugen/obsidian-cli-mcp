import { z } from 'zod'
import type { McpServer } from '@modelcontextprotocol/sdk/server/mcp.js'
import type { ObsidianCliService } from '../../services/obsidian-cli.service.js'
import { runCorePluginCommand } from '../core-plugin-command.js'
import { onOffFlag } from '../on-off-flag.js'

type DevMobileParams = {
  enabled: boolean
  vault: string | undefined
}

export function devMobileHandler({ enabled, vault }: DevMobileParams, cli: ObsidianCliService) {
  return runCorePluginCommand(cli, 'dev:mobile', { ...onOffFlag(enabled), vault }, enabled ? 'Mobile emulation enabled.' : 'Mobile emulation disabled.')
}

export function registerDevMobileTool(server: McpServer, cli: ObsidianCliService): void {
  server.registerTool(
    'obsidian_dev_mobile',
    {
      title: 'Dev Mobile Emulation',
      description:
        'Enable or disable the mobile emulation of the Obsidian app (developer tool, opt-in). ' +
        'Use this when the user asks to test a plugin, a theme or a snippet in the mobile layout. ' +
        'Changes the state of the running app: disable it when the session is over.',
      inputSchema: {
        enabled: z.boolean().describe('true enables mobile emulation, false disables it'),
        vault: z.string().optional().describe('Vault name. Uses default vault if omitted.'),
      },
    },
    (params) => devMobileHandler(params, cli),
  )
}
