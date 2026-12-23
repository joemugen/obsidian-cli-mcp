import type { McpServer } from '@modelcontextprotocol/sdk/server/mcp.js'
import type { ObsidianCliService } from '../../services/obsidian-cli.service.js'
import { registerPluginsRestrictTool } from './plugins-restrict.tool.js'
import { registerReloadVaultTool } from './reload-vault.tool.js'
import { registerSyncToggleTool } from './sync-toggle.tool.js'

export function registerLifecycleTools(server: McpServer, cli: ObsidianCliService): void {
  registerPluginsRestrictTool(server, cli)
  registerReloadVaultTool(server, cli)
  registerSyncToggleTool(server, cli)
}
