import { z } from 'zod'
import type { McpServer } from '@modelcontextprotocol/sdk/server/mcp.js'
import type { ObsidianCliService } from '../../services/obsidian-cli.service.js'
import { runCorePluginCommand } from '../core-plugin-command.js'

type OpenFileParams = {
  file: string | undefined
  path: string | undefined
  newtab: boolean | undefined
  vault: string | undefined
}

export function openFileHandler(params: OpenFileParams, cli: ObsidianCliService) {
  return runCorePluginCommand(cli, 'open', params, 'File opened.')
}

export function registerOpenFileTool(server: McpServer, cli: ObsidianCliService): void {
  server.registerTool(
    'obsidian_open_file',
    {
      title: 'Open File',
      description:
        'Open a file in the Obsidian app, optionally in a new tab. ' +
        'Use this when the user asks to open, show or bring up a note in Obsidian. ' +
        'It changes what the user sees on screen; to read the content, use obsidian_read_note instead.',
      inputSchema: {
        file: z.string().optional().describe('File name (resolved like a wikilink)'),
        path: z.string().optional().describe('Exact file path (e.g. folder/note.md)'),
        newtab: z.boolean().optional().describe('Open in a new tab'),
        vault: z.string().optional().describe('Vault name. Uses default vault if omitted.'),
      },
    },
    (params) => openFileHandler(params, cli),
  )
}
