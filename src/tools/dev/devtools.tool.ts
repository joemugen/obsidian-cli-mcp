import { z } from 'zod'
import type { McpServer } from '@modelcontextprotocol/sdk/server/mcp.js'
import type { ObsidianCliService } from '../../services/obsidian-cli.service.js'
import { runCorePluginCommand } from '../core-plugin-command.js'

type DevtoolsParams = {
  vault: string | undefined
}

export function devtoolsHandler(params: DevtoolsParams, cli: ObsidianCliService) {
  return runCorePluginCommand(cli, 'devtools', params, 'Dev tools toggled.')
}

export function registerDevtoolsTool(server: McpServer, cli: ObsidianCliService): void {
  server.registerTool(
    'obsidian_devtools',
    {
      title: 'Toggle Dev Tools',
      description:
        'Toggle the Electron developer tools window of the Obsidian app (developer tool, opt-in). ' +
        'Use this when the user asks to open or close the developer tools. ' +
        'It acts on the visible app window, and calling it again reverses it.',
      inputSchema: {
        vault: z.string().optional().describe('Vault name. Uses default vault if omitted.'),
      },
    },
    (params) => devtoolsHandler(params, cli),
  )
}
