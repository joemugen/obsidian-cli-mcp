import { z } from 'zod'
import type { McpServer } from '@modelcontextprotocol/sdk/server/mcp.js'
import type { ObsidianCliService } from '../../services/obsidian-cli.service.js'
import { runCorePluginCommand } from '../core-plugin-command.js'

type CreateUniqueNoteParams = {
  name: string | undefined
  content: string | undefined
  paneType: 'tab' | 'split' | 'window' | undefined
  raw: boolean | undefined
  vault: string | undefined
}

export function createUniqueNoteHandler(params: CreateUniqueNoteParams, cli: ObsidianCliService) {
  return runCorePluginCommand(cli, 'unique', params, 'Unique note created.')
}

export function registerCreateUniqueNoteTool(server: McpServer, cli: ObsidianCliService): void {
  server.registerTool(
    'obsidian_create_unique_note',
    {
      title: 'Create Unique Note',
      description:
        'Create a unique note (Zettelkasten-style, with a timestamp-based unique name) with optional content. ' +
        'Use this when the user asks for a unique note, a Zettelkasten note, or a new note whose name must never collide. ' +
        'Requires the "Unique note creator" core plugin: if it is disabled, the CLI error is returned with isError:true.',
      inputSchema: {
        name: z.string().optional().describe('Note name'),
        content: z.string().optional().describe('Initial content'),
        paneType: z.enum(['tab', 'split', 'window']).optional().describe('Pane type to open the note in'),
        raw: z.boolean().optional().describe('Keep backslashes as typed: literal \\n and \\t are NOT converted to newline/tab. Requires Obsidian CLI >= 1.16.'),
        vault: z.string().optional().describe('Vault name. Uses default vault if omitted.'),
      },
    },
    (params) => createUniqueNoteHandler(params, cli),
  )
}
