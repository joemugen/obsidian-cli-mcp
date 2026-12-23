import { z } from 'zod'
import type { McpServer } from '@modelcontextprotocol/sdk/server/mcp.js'
import type { ObsidianCliService } from '../../services/obsidian-cli.service.js'
import { runCorePluginCommand } from '../core-plugin-command.js'

type PublishAddParams = {
  file: string | undefined
  path: string | undefined
  vault: string | undefined
}

export function publishAddHandler(params: PublishAddParams, cli: ObsidianCliService) {
  return runCorePluginCommand(cli, 'publish:add', params, 'Note added to the publish selection.')
}

export function registerPublishAddTool(server: McpServer, cli: ObsidianCliService): void {
  server.registerTool(
    'obsidian_publish_add',
    {
      title: 'Publish Add',
      description:
        'Add a note to Obsidian Publish; this can make the note publicly visible on the published site. Use this only when the user explicitly asks to publish a note. ' +
        'Requires the Publish core plugin: if it is disabled, the CLI error is returned with isError:true.',
      inputSchema: {
        file: z.string().optional().describe('Note name (resolved like a wikilink)'),
        path: z.string().optional().describe('Exact note path (e.g. folder/note.md)'),
        vault: z.string().optional().describe('Vault name. Uses default vault if omitted.'),
      },
    },
    (params) => publishAddHandler(params, cli),
  )
}
