import { z } from 'zod'
import type { McpServer } from '@modelcontextprotocol/sdk/server/mcp.js'
import type { ObsidianCliService } from '../../services/obsidian-cli.service.js'
import { runCorePluginCommand } from '../core-plugin-command.js'

type PublishStatusParams = {
  vault: string | undefined
}

export function publishStatusHandler(params: PublishStatusParams, cli: ObsidianCliService) {
  return runCorePluginCommand(cli, 'publish:status', params, 'Nothing to publish.')
}

export function registerPublishStatusTool(server: McpServer, cli: ObsidianCliService): void {
  server.registerTool(
    'obsidian_publish_status',
    {
      title: 'Publish Status',
      description:
        'Show the Obsidian Publish status of the vault, such as notes with pending changes. Use this when the user asks what is new, changed or waiting to be published. ' +
        'Requires the Publish core plugin: if it is disabled, the CLI error is returned with isError:true.',
      inputSchema: {
        vault: z.string().optional().describe('Vault name. Uses default vault if omitted.'),
      },
    },
    (params) => publishStatusHandler(params, cli),
  )
}
