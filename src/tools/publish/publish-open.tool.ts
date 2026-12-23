import { z } from 'zod'
import type { McpServer } from '@modelcontextprotocol/sdk/server/mcp.js'
import type { ObsidianCliService } from '../../services/obsidian-cli.service.js'
import { runCorePluginCommand } from '../core-plugin-command.js'

type PublishOpenParams = {
  file: string | undefined
  path: string | undefined
  vault: string | undefined
}

export function publishOpenHandler(params: PublishOpenParams, cli: ObsidianCliService) {
  return runCorePluginCommand(cli, 'publish:open', params, 'Published note opened.')
}

export function registerPublishOpenTool(server: McpServer, cli: ObsidianCliService): void {
  server.registerTool(
    'obsidian_publish_open',
    {
      title: 'Publish Open',
      description:
        'Open a note on its Obsidian Publish site. Use this when the user asks to open or view the published version of a note. ' +
        'Requires the Publish core plugin: if it is disabled, the CLI error is returned with isError:true.',
      inputSchema: {
        file: z.string().optional().describe('Note name (resolved like a wikilink)'),
        path: z.string().optional().describe('Exact note path (e.g. folder/note.md)'),
        vault: z.string().optional().describe('Vault name. Uses default vault if omitted.'),
      },
    },
    (params) => publishOpenHandler(params, cli),
  )
}
