import { z } from 'zod'
import type { McpServer } from '@modelcontextprotocol/sdk/server/mcp.js'
import type { ObsidianCliService } from '../../services/obsidian-cli.service.js'
import { runCorePluginCommand } from '../core-plugin-command.js'

type ListWorkspacesParams = {
  vault: string | undefined
}

export function listWorkspacesHandler(params: ListWorkspacesParams, cli: ObsidianCliService) {
  return runCorePluginCommand(cli, 'workspaces', params, 'No saved workspaces.')
}

export function registerListWorkspacesTool(server: McpServer, cli: ObsidianCliService): void {
  server.registerTool(
    'obsidian_list_workspaces',
    {
      title: 'List Workspaces',
      description:
        'List the saved workspaces (named window and pane layouts) of the vault. ' +
        'Use this when the user asks which workspaces exist or before loading or deleting one. ' +
        'Requires the Workspaces core plugin: if it is disabled, the CLI error is returned with isError:true.',
      inputSchema: {
        vault: z.string().optional().describe('Vault name. Uses default vault if omitted.'),
      },
    },
    (params) => listWorkspacesHandler(params, cli),
  )
}
