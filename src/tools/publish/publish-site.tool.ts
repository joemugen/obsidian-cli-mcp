import { z } from 'zod'
import type { McpServer } from '@modelcontextprotocol/sdk/server/mcp.js'
import type { ObsidianCliService } from '../../services/obsidian-cli.service.js'
import { runCorePluginCommand } from '../core-plugin-command.js'

type PublishSiteParams = {
  vault: string | undefined
}

export function publishSiteHandler(params: PublishSiteParams, cli: ObsidianCliService) {
  return runCorePluginCommand(cli, 'publish:site', params, 'No publish site configured.')
}

export function registerPublishSiteTool(server: McpServer, cli: ObsidianCliService): void {
  server.registerTool(
    'obsidian_publish_site',
    {
      title: 'Publish Site',
      description:
        'Show the Obsidian Publish site of the vault. Use this when the user asks about the publish site or its address. ' +
        'Requires the Publish core plugin: if it is disabled, the CLI error is returned with isError:true.',
      inputSchema: {
        vault: z.string().optional().describe('Vault name. Uses default vault if omitted.'),
      },
    },
    (params) => publishSiteHandler(params, cli),
  )
}
