import { z } from 'zod'
import type { McpServer } from '@modelcontextprotocol/sdk/server/mcp.js'
import type { ObsidianCliService } from '../../services/obsidian-cli.service.js'
import { runCorePluginCommand } from '../core-plugin-command.js'

type DevCssParams = {
  selector: string
  prop: string | undefined
  vault: string | undefined
}

export function devCssHandler(params: DevCssParams, cli: ObsidianCliService) {
  return runCorePluginCommand(cli, 'dev:css', params, 'No matching CSS rule.')
}

export function registerDevCssTool(server: McpServer, cli: ObsidianCliService): void {
  server.registerTool(
    'obsidian_dev_css',
    {
      title: 'Dev CSS Inspect',
      description:
        'Inspect the CSS rules applied to an element of the Obsidian app, with their source locations (developer tool, opt-in). ' +
        'Use this when the user asks which stylesheet, theme or snippet sets a style, or why an element looks the way it does.',
      inputSchema: {
        selector: z.string().trim().min(1).describe('CSS selector (required)'),
        prop: z.string().optional().describe('Only show rules that set this property'),
        vault: z.string().optional().describe('Vault name. Uses default vault if omitted.'),
      },
    },
    (params) => devCssHandler(params, cli),
  )
}
