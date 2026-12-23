import { readdirSync } from 'node:fs'
import { join } from 'node:path'
import { describe, it, expect, vi } from 'vitest'
import { McpServer } from '@modelcontextprotocol/sdk/server/mcp.js'
import { createServer } from '../src/server.js'

const TOOLS_DIR = join(import.meta.dirname, '../src/tools')

const countToolFiles = (dir: string): number =>
  readdirSync(dir, { withFileTypes: true }).reduce(
    (total, entry) => total + (entry.isDirectory() ? countToolFiles(join(dir, entry.name)) : Number(entry.name.endsWith('.tool.ts'))),
    0,
  )

const registeredToolNames = (): string[] => {
  const registerTool = vi.spyOn(McpServer.prototype, 'registerTool').mockImplementation(() => undefined as never)
  createServer()
  const names = registerTool.mock.calls.map(([name]) => name)
  registerTool.mockRestore()
  return names
}

describe('createServer', () => {
  it('registers every tool file exactly once', () => {
    const names = registeredToolNames()

    expect(new Set(names).size).toBe(names.length)
    expect(names).toHaveLength(countToolFiles(TOOLS_DIR))
  })

  it('registers the core-plugin tools', () => {
    expect(registeredToolNames()).toEqual(
      expect.arrayContaining([
        'obsidian_create_unique_note',
        'obsidian_list_workspaces',
        'obsidian_save_workspace',
        'obsidian_load_workspace',
        'obsidian_delete_workspace',
        'obsidian_open_web',
        'obsidian_publish_add',
        'obsidian_publish_list',
        'obsidian_publish_open',
        'obsidian_publish_remove',
        'obsidian_publish_site',
        'obsidian_publish_status',
      ]),
    )
  })
})
