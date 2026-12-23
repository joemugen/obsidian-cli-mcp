import { vi } from 'vitest'
import { z } from 'zod'
import type { McpServer } from '@modelcontextprotocol/sdk/server/mcp.js'
import type { ObsidianCliService } from '../../src/services/obsidian-cli.service.js'

type RegisterTool = (server: McpServer, cli: ObsidianCliService) => void

export async function callRegisteredTool(register: RegisterTool, input: Record<string, unknown>) {
  const cli = { run: vi.fn().mockResolvedValue('output') } as unknown as ObsidianCliService
  const server = { registerTool: vi.fn() }
  register(server as unknown as McpServer, cli)
  const [, config, handler] = server.registerTool.mock.calls[0]

  await handler(z.object(config.inputSchema).parse(input))

  return cli
}
