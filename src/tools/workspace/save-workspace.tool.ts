import { z } from 'zod'
import type { McpServer } from '@modelcontextprotocol/sdk/server/mcp.js'
import type { ObsidianCliService } from '../../services/obsidian-cli.service.js'
import { runCorePluginCommand } from '../core-plugin-command.js'

type SaveWorkspaceParams = {
  name: string | undefined
  vault: string | undefined
}

export function saveWorkspaceHandler(params: SaveWorkspaceParams, cli: ObsidianCliService) {
  return runCorePluginCommand(cli, 'workspace:save', params, 'Workspace saved.')
}

export function registerSaveWorkspaceTool(server: McpServer, cli: ObsidianCliService): void {
  server.registerTool(
    'obsidian_save_workspace',
    {
      title: 'Save Workspace',
      description:
        'Save the current window and pane layout as a named workspace. ' +
        'Use this when the user asks to save, store or snapshot the current workspace layout. ' +
        'Requires the Workspaces core plugin: if it is disabled, the CLI error is returned with isError:true.',
      inputSchema: {
        name: z.string().optional().describe('Workspace name'),
        vault: z.string().optional().describe('Vault name. Uses default vault if omitted.'),
      },
    },
    (params) => saveWorkspaceHandler(params, cli),
  )
}
