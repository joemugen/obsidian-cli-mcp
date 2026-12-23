import { z } from 'zod'
import type { McpServer } from '@modelcontextprotocol/sdk/server/mcp.js'
import type { ObsidianCliService } from '../../services/obsidian-cli.service.js'
import { runCorePluginCommand } from '../core-plugin-command.js'

type DeleteWorkspaceParams = {
  name: string
  vault: string | undefined
}

export function deleteWorkspaceHandler(params: DeleteWorkspaceParams, cli: ObsidianCliService) {
  return runCorePluginCommand(cli, 'workspace:delete', params, 'Workspace deleted.')
}

export function registerDeleteWorkspaceTool(server: McpServer, cli: ObsidianCliService): void {
  server.registerTool(
    'obsidian_delete_workspace',
    {
      title: 'Delete Workspace',
      description:
        'Delete a saved workspace. This cannot be undone. ' +
        'Use this when the user explicitly asks to delete or remove a saved workspace. ' +
        'Requires the Workspaces core plugin: if it is disabled, the CLI error is returned with isError:true.',
      annotations: { destructiveHint: true },
      inputSchema: {
        name: z.string().min(1).describe('Name of the saved workspace to delete'),
        vault: z.string().optional().describe('Vault name. Uses default vault if omitted.'),
      },
    },
    (params) => deleteWorkspaceHandler(params, cli),
  )
}
