import { z } from 'zod'
import type { McpServer } from '@modelcontextprotocol/sdk/server/mcp.js'
import type { ObsidianCliService } from '../../services/obsidian-cli.service.js'
import { runCorePluginCommand } from '../core-plugin-command.js'

type OpenRandomParams = {
  folder: string | undefined
  newtab: boolean | undefined
  vault: string | undefined
}

export function openRandomHandler(params: OpenRandomParams, cli: ObsidianCliService) {
  return runCorePluginCommand(cli, 'random', params, 'Random note opened.')
}

export function registerOpenRandomTool(server: McpServer, cli: ObsidianCliService): void {
  server.registerTool(
    'obsidian_open_random',
    {
      title: 'Open Random Note',
      description:
        'Open a random note in the Obsidian app, from the whole vault or from a folder, optionally in a new tab. ' +
        'Use this when the user wants to see a random note on screen. ' +
        'It changes what the user sees; to get the content of a random note, use obsidian_random_read instead.',
      inputSchema: {
        folder: z.string().optional().describe('Folder to pick a random note from'),
        newtab: z.boolean().optional().describe('Open in a new tab'),
        vault: z.string().optional().describe('Vault name. Uses default vault if omitted.'),
      },
    },
    (params) => openRandomHandler(params, cli),
  )
}
