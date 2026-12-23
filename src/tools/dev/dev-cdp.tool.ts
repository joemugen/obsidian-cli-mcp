import { z } from 'zod'
import type { McpServer } from '@modelcontextprotocol/sdk/server/mcp.js'
import type { ObsidianCliService } from '../../services/obsidian-cli.service.js'
import { runCorePluginCommand } from '../core-plugin-command.js'

type DevCdpParams = {
  method: string
  params: string | undefined
  vault: string | undefined
}

export function devCdpHandler(params: DevCdpParams, cli: ObsidianCliService) {
  return runCorePluginCommand(cli, 'dev:cdp', params, 'CDP command executed.')
}

export function registerDevCdpTool(server: McpServer, cli: ObsidianCliService): void {
  server.registerTool(
    'obsidian_dev_cdp',
    {
      title: 'Dev CDP Command',
      description:
        'SENSITIVE: runs an arbitrary Chrome DevTools Protocol command against the Obsidian app (developer tool, opt-in). ' +
        'It can read or change anything the app can reach, including running code and reading page content. ' +
        'Only call it when the user explicitly asks for a specific CDP method, and never to work around another tool. ' +
        'Use this when the user asks to call a CDP method such as Runtime.evaluate or Page.captureScreenshot.',
      inputSchema: {
        method: z.string().trim().min(1).describe('CDP method to call, e.g. Runtime.evaluate (required)'),
        params: z.string().trim().min(1).optional().describe('Method parameters as a JSON string'),
        vault: z.string().optional().describe('Vault name. Uses default vault if omitted.'),
      },
    },
    (params) => devCdpHandler(params, cli),
  )
}
