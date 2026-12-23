import { z } from 'zod'
import type { McpServer } from '@modelcontextprotocol/sdk/server/mcp.js'
import type { ObsidianCliService } from '../../services/obsidian-cli.service.js'

type FolderInfoParams = {
  path: string
  info: 'files' | 'folders' | 'size' | undefined
  vault: string | undefined
}

export async function folderInfoHandler(params: FolderInfoParams, cli: ObsidianCliService) {
  try {
    const output = await cli.run('folder', params)
    return { content: [{ type: 'text' as const, text: output }] }
  } catch (error) {
    return { isError: true, content: [{ type: 'text' as const, text: (error as Error).message }] }
  }
}

export function registerFolderInfoTool(server: McpServer, cli: ObsidianCliService): void {
  server.registerTool(
    'obsidian_folder_info',
    {
      title: 'Folder Info',
      description: 'Get information about a folder in the vault: number of files, number of subfolders, or total size. Use this when the user asks how many notes a folder contains, how big a folder is, or wants an overview of a folder.',
      inputSchema: {
        path: z.string().min(1).describe('Folder path relative to the vault root, without trailing slash. Use "/" for the vault root itself.'),
        info: z.enum(['files', 'folders', 'size']).optional().describe('Return only this metric. Returns all folder information if omitted.'),
        vault: z.string().optional().describe('Vault name. Uses default vault if omitted.'),
      },
    },
    (params) => folderInfoHandler(params, cli),
  )
}
