import { z } from 'zod'
import type { McpServer } from '@modelcontextprotocol/sdk/server/mcp.js'
import type { ObsidianCliService } from '../../services/obsidian-cli.service.js'
import { runCorePluginCommand } from '../core-plugin-command.js'

type DevScreenshotParams = {
  path: string | undefined
  vault: string | undefined
}

export function devScreenshotHandler(params: DevScreenshotParams, cli: ObsidianCliService) {
  return runCorePluginCommand(cli, 'dev:screenshot', params, 'Screenshot taken.')
}

export function registerDevScreenshotTool(server: McpServer, cli: ObsidianCliService): void {
  server.registerTool(
    'obsidian_dev_screenshot',
    {
      title: 'Dev Screenshot',
      description:
        'SENSITIVE: takes a screenshot of the Obsidian app and writes the image file to disk (developer tool, opt-in). ' +
        'The image can show note content, and an existing file at the target path may be overwritten. ' +
        'Only call it when the user explicitly asks for a screenshot. ' +
        'Use this when the user asks to capture the Obsidian window.',
      inputSchema: {
        path: z.string().optional().describe('Output file path. The CLI picks a default when omitted.'),
        vault: z.string().optional().describe('Vault name. Uses default vault if omitted.'),
      },
    },
    (params) => devScreenshotHandler(params, cli),
  )
}
