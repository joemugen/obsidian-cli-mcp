import type { McpServer } from '@modelcontextprotocol/sdk/server/mcp.js'
import type { ObsidianCliService } from './services/obsidian-cli.service.js'

export type OptInToolGroup = {
  envVar: string
  register: (server: McpServer, cli: ObsidianCliService) => void
}

const ENABLED_VALUE = '1'

export function registerOptInToolGroups(
  server: McpServer,
  cli: ObsidianCliService,
  groups: readonly OptInToolGroup[],
  env: NodeJS.ProcessEnv,
): void {
  groups
    .filter((group) => env[group.envVar] === ENABLED_VALUE)
    .forEach((group) => group.register(server, cli))
}
