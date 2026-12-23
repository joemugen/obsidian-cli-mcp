import { z } from 'zod'
import type { McpServer } from '@modelcontextprotocol/sdk/server/mcp.js'
import type { ObsidianCliService } from '../../services/obsidian-cli.service.js'
import { runOnExplicitTarget } from './run-on-explicit-target.js'

type PublishRemoveParams = {
  file: string | undefined
  path: string | undefined
  vault: string | undefined
}

export function publishRemoveHandler(params: PublishRemoveParams, cli: ObsidianCliService) {
  return runOnExplicitTarget(cli, 'publish:remove', params, 'Note removed from the publish selection.')
}

export function registerPublishRemoveTool(server: McpServer, cli: ObsidianCliService): void {
  server.registerTool(
    'obsidian_publish_remove',
    {
      title: 'Publish Remove',
      description:
        'Remove a note from Obsidian Publish so it is no longer part of the published site. Use this when the user asks to unpublish a note. file or path is required, the active note is never used. ' +
        'Requires the Publish core plugin: if it is disabled, the CLI error is returned with isError:true.',
      annotations: { destructiveHint: true },
      inputSchema: {
        file: z.string().optional().describe('Note name (resolved like a wikilink)'),
        path: z.string().optional().describe('Exact note path (e.g. folder/note.md)'),
        vault: z.string().optional().describe('Vault name. Uses default vault if omitted.'),
      },
    },
    (params) => publishRemoveHandler(params, cli),
  )
}
