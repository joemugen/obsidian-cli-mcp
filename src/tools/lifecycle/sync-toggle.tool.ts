import { z } from 'zod'
import type { McpServer } from '@modelcontextprotocol/sdk/server/mcp.js'
import type { ObsidianCliService } from '../../services/obsidian-cli.service.js'
import { runCorePluginCommand } from '../core-plugin-command.js'
import { onOffFlag } from '../on-off-flag.js'

type SyncToggleParams = {
  enabled: boolean
  vault: string | undefined
}

export function syncToggleHandler({ enabled, vault }: SyncToggleParams, cli: ObsidianCliService) {
  return runCorePluginCommand(cli, 'sync', { ...onOffFlag(enabled), vault }, enabled ? 'Sync resumed.' : 'Sync paused.')
}

export function registerSyncToggleTool(server: McpServer, cli: ObsidianCliService): void {
  server.registerTool(
    'obsidian_sync_toggle',
    {
      title: 'Pause or Resume Sync',
      description:
        'Pause or resume Obsidian Sync (app lifecycle tool, opt-in; requires Obsidian Sync). ' +
        'Only call it when the user explicitly asks to pause or resume sync. ' +
        'While sync is paused this vault stops exchanging changes with the other devices: resume it when the user is done.',
      inputSchema: {
        enabled: z.boolean().describe('true resumes sync, false pauses it'),
        vault: z.string().optional().describe('Vault name. Uses default vault if omitted.'),
      },
    },
    (params) => syncToggleHandler(params, cli),
  )
}
