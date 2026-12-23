import { z } from 'zod'
import type { McpServer } from '@modelcontextprotocol/sdk/server/mcp.js'
import type { ObsidianCliService } from '../../services/obsidian-cli.service.js'
import { runCorePluginCommand } from '../core-plugin-command.js'

type LoadWorkspaceParams = {
  name: string
  vault: string | undefined
}

export function loadWorkspaceHandler(params: LoadWorkspaceParams, cli: ObsidianCliService) {
  return runCorePluginCommand(cli, 'workspace:load', params, 'Workspace loaded.')
}

export function registerLoadWorkspaceTool(server: McpServer, cli: ObsidianCliService): void {
  server.registerTool(
    'obsidian_load_workspace',
    {
      title: 'Load Workspace',
      description:
        'Load a saved workspace, replacing the current window and pane layout. ' +
        'Use this when the user asks to switch to, restore or open a saved workspace. ' +
        'Requires the Workspaces core plugin: if it is disabled, the CLI error is returned with isError:true.',
      inputSchema: {
        name: z.string().min(1).describe('Name of the saved workspace to load'),
        vault: z.string().optional().describe('Vault name. Uses default vault if omitted.'),
      },
    },
    (params) => loadWorkspaceHandler(params, cli),
  )
}
