import type { McpServer } from '@modelcontextprotocol/sdk/server/mcp.js'
import type { ObsidianCliService } from '../../services/obsidian-cli.service.js'
import { registerDevCdpTool } from './dev-cdp.tool.js'
import { registerDevConsoleTool } from './dev-console.tool.js'
import { registerDevCssTool } from './dev-css.tool.js'
import { registerDevDebugTool } from './dev-debug.tool.js'
import { registerDevDomTool } from './dev-dom.tool.js'
import { registerDevErrorsTool } from './dev-errors.tool.js'
import { registerDevMobileTool } from './dev-mobile.tool.js'
import { registerDevScreenshotTool } from './dev-screenshot.tool.js'
import { registerDevStartupTool } from './dev-startup.tool.js'
import { registerDevtoolsTool } from './devtools.tool.js'
import { registerReloadPluginTool } from './reload-plugin.tool.js'

export function registerDevTools(server: McpServer, cli: ObsidianCliService): void {
  registerDevCdpTool(server, cli)
  registerDevConsoleTool(server, cli)
  registerDevCssTool(server, cli)
  registerDevDebugTool(server, cli)
  registerDevDomTool(server, cli)
  registerDevErrorsTool(server, cli)
  registerDevMobileTool(server, cli)
  registerDevScreenshotTool(server, cli)
  registerDevStartupTool(server, cli)
  registerDevtoolsTool(server, cli)
  registerReloadPluginTool(server, cli)
}
