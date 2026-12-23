import { z } from 'zod'
import type { McpServer } from '@modelcontextprotocol/sdk/server/mcp.js'
import type { ObsidianCliService } from '../../services/obsidian-cli.service.js'
import { runCorePluginCommand } from '../core-plugin-command.js'

type DevStartupParams = {
  format: 'json' | 'text' | undefined
  vault: string | undefined
}

export function devStartupHandler(params: DevStartupParams, cli: ObsidianCliService) {
  return runCorePluginCommand(cli, 'dev:startup', params, 'No start-up timing available.')
}

export function registerDevStartupTool(server: McpServer, cli: ObsidianCliService): void {
  server.registerTool(
    'obsidian_dev_startup',
    {
      title: 'Dev Start-up Time',
      description:
        'Show the start-up time breakdown of the Obsidian app (developer tool, opt-in). ' +
        'Use this when the user asks why Obsidian starts slowly or which plugin slows the start-up down.',
      inputSchema: {
        format: z.enum(['json', 'text']).optional().describe('Output format (default: text)'),
        vault: z.string().optional().describe('Vault name. Uses default vault if omitted.'),
      },
    },
    (params) => devStartupHandler(params, cli),
  )
}
