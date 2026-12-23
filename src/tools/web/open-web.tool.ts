import { z } from 'zod'
import type { McpServer } from '@modelcontextprotocol/sdk/server/mcp.js'
import type { ObsidianCliService } from '../../services/obsidian-cli.service.js'
import { runCorePluginCommand } from '../core-plugin-command.js'

type OpenWebParams = {
  url: string
  vault: string | undefined
}

export function openWebHandler(params: OpenWebParams, cli: ObsidianCliService) {
  return runCorePluginCommand(cli, 'web', params, 'Web page opened.')
}

export function registerOpenWebTool(server: McpServer, cli: ObsidianCliService): void {
  server.registerTool(
    'obsidian_open_web',
    {
      title: 'Open Web Page',
      description:
        'Open a URL in the Obsidian web viewer. ' +
        'Use this when the user asks to open a web page or a link inside Obsidian. ' +
        'Requires the Web viewer core plugin: if it is disabled, the CLI error is returned with isError:true.',
      inputSchema: {
        url: z.string().min(1).describe('URL to open'),
        vault: z.string().optional().describe('Vault name. Uses default vault if omitted.'),
      },
    },
    (params) => openWebHandler(params, cli),
  )
}
