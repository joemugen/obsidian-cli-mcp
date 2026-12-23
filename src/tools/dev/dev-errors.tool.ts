import { z } from 'zod'
import type { McpServer } from '@modelcontextprotocol/sdk/server/mcp.js'
import type { ObsidianCliService } from '../../services/obsidian-cli.service.js'
import { runCorePluginCommand } from '../core-plugin-command.js'

type DevErrorsParams = {
  clear: boolean | undefined
  vault: string | undefined
}

export function devErrorsHandler(params: DevErrorsParams, cli: ObsidianCliService) {
  return runCorePluginCommand(cli, 'dev:errors', params, 'No errors captured.')
}

export function registerDevErrorsTool(server: McpServer, cli: ObsidianCliService): void {
  server.registerTool(
    'obsidian_dev_errors',
    {
      title: 'Dev Errors',
      description:
        'Show the JavaScript errors captured in the Obsidian app (developer tool, opt-in). ' +
        'Use this when the user asks what errors Obsidian or a plugin has thrown. ' +
        'Pass clear to empty the error buffer.',
      inputSchema: {
        clear: z.boolean().optional().describe('Clear the error buffer'),
        vault: z.string().optional().describe('Vault name. Uses default vault if omitted.'),
      },
    },
    (params) => devErrorsHandler(params, cli),
  )
}
