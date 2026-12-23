import { z } from 'zod'
import type { McpServer } from '@modelcontextprotocol/sdk/server/mcp.js'
import type { ObsidianCliService } from '../../services/obsidian-cli.service.js'
import { runCorePluginCommand } from '../core-plugin-command.js'

type DevDomParams = {
  selector: string
  total: boolean | undefined
  text: boolean | undefined
  inner: boolean | undefined
  all: boolean | undefined
  attr: string | undefined
  css: string | undefined
  vault: string | undefined
}

export function devDomHandler(params: DevDomParams, cli: ObsidianCliService) {
  return runCorePluginCommand(cli, 'dev:dom', params, 'No matching element.')
}

export function registerDevDomTool(server: McpServer, cli: ObsidianCliService): void {
  server.registerTool(
    'obsidian_dev_dom',
    {
      title: 'Dev DOM Query',
      description:
        'Query DOM elements of the Obsidian app with a CSS selector (developer tool, opt-in). ' +
        'Use this when the user asks to inspect the interface, find an element, read its HTML, text, attribute or computed CSS value. ' +
        'Returns the first match unless all is set.',
      inputSchema: {
        selector: z.string().trim().min(1).describe('CSS selector (required)'),
        total: z.boolean().optional().describe('Return the element count only'),
        text: z.boolean().optional().describe('Return the text content'),
        inner: z.boolean().optional().describe('Return innerHTML instead of outerHTML'),
        all: z.boolean().optional().describe('Return all matches instead of the first one'),
        attr: z.string().optional().describe('Return the value of this attribute'),
        css: z.string().optional().describe('Return the value of this CSS property'),
        vault: z.string().optional().describe('Vault name. Uses default vault if omitted.'),
      },
    },
    (params) => devDomHandler(params, cli),
  )
}
