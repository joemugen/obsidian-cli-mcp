import { z } from 'zod'
import type { McpServer } from '@modelcontextprotocol/sdk/server/mcp.js'
import type { ObsidianCliService } from '../../services/obsidian-cli.service.js'

type AppendDailyParams = { content: string; inline: boolean | undefined; vault: string | undefined; raw: boolean | undefined; heading: string | undefined; open: boolean | undefined; paneType: 'tab' | 'split' | 'window' | undefined }

export async function appendDailyHandler(params: AppendDailyParams, cli: ObsidianCliService) {
  try {
    const output = await cli.run('daily:append', params)
    return { content: [{ type: 'text' as const, text: output || 'Content appended to daily note.' }] }
  } catch (error) {
    return { isError: true, content: [{ type: 'text' as const, text: (error as Error).message }] }
  }
}

export function registerAppendDailyTool(server: McpServer, cli: ObsidianCliService): void {
  server.registerTool(
    'obsidian_append_daily',
    {
      title: "Append to Daily Note",
      description: "Append content to today's daily note",
      inputSchema: {
        content: z.string().describe('Content to append (required)'),
        inline: z.boolean().optional().describe('Append without leading newline'),
        vault: z.string().optional().describe('Vault name. Uses default vault if omitted.'),
        raw: z.boolean().optional().describe('Keep backslashes as typed: literal \\n and \\t are NOT converted to newline/tab. Requires Obsidian CLI >= 1.16.'),
        heading: z.string().optional().describe('Target heading section: append within this heading instead of the whole note'),
        open: z.boolean().optional().describe('Open the daily note in the app after writing to it'),
        paneType: z.enum(['tab', 'split', 'window']).optional().describe('Where to open the note: tab, split or window'),
      },
    },
    (params) => appendDailyHandler(params, cli),
  )
}
