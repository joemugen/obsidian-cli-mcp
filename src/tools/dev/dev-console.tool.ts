import { z } from 'zod'
import type { McpServer } from '@modelcontextprotocol/sdk/server/mcp.js'
import type { ObsidianCliService } from '../../services/obsidian-cli.service.js'
import { runCorePluginCommand } from '../core-plugin-command.js'

type DevConsoleParams = {
  clear: boolean | undefined
  limit: number | undefined
  level: 'log' | 'warn' | 'error' | 'info' | 'debug' | undefined
  vault: string | undefined
}

export function devConsoleHandler(params: DevConsoleParams, cli: ObsidianCliService) {
  return runCorePluginCommand(cli, 'dev:console', { ...params, limit: params.limit?.toString() }, 'No console messages.')
}

export function registerDevConsoleTool(server: McpServer, cli: ObsidianCliService): void {
  server.registerTool(
    'obsidian_dev_console',
    {
      title: 'Dev Console',
      description:
        'Show the console messages captured in the Obsidian app (developer tool, opt-in). ' +
        'Use this when the user asks to see console output, logs or warnings while debugging a plugin, a theme or a snippet. ' +
        'Pass clear to empty the console buffer.',
      inputSchema: {
        clear: z.boolean().optional().describe('Clear the console buffer'),
        limit: z.number().int().positive().optional().describe('Maximum number of messages to show (CLI default: 50)'),
        level: z.enum(['log', 'warn', 'error', 'info', 'debug']).optional().describe('Only show messages of this level'),
        vault: z.string().optional().describe('Vault name. Uses default vault if omitted.'),
      },
    },
    (params) => devConsoleHandler(params, cli),
  )
}
