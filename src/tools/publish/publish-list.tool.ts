import { z } from 'zod'
import type { McpServer } from '@modelcontextprotocol/sdk/server/mcp.js'
import type { ObsidianCliService } from '../../services/obsidian-cli.service.js'
import { runCorePluginCommand } from '../core-plugin-command.js'

type PublishListParams = {
  vault: string | undefined
}

export function publishListHandler(params: PublishListParams, cli: ObsidianCliService) {
  return runCorePluginCommand(cli, 'publish:list', params, 'No published notes.')
}

export function registerPublishListTool(server: McpServer, cli: ObsidianCliService): void {
  server.registerTool(
    'obsidian_publish_list',
    {
      title: 'Publish List',
      description:
        'List the notes of the vault that are on Obsidian Publish. Use this when the user asks which notes are published. ' +
        'Requires the Publish core plugin: if it is disabled, the CLI error is returned with isError:true.',
      inputSchema: {
        vault: z.string().optional().describe('Vault name. Uses default vault if omitted.'),
      },
    },
    (params) => publishListHandler(params, cli),
  )
}
