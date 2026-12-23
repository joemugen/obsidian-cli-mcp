import { readdirSync, readFileSync } from 'node:fs'
import { join } from 'node:path'
import { describe, it, expect, vi } from 'vitest'
import { Client } from '@modelcontextprotocol/sdk/client/index.js'
import { InMemoryTransport } from '@modelcontextprotocol/sdk/inMemory.js'
import { McpServer } from '@modelcontextprotocol/sdk/server/mcp.js'
import { createServer } from '../src/server.js'

const TOOLS_DIR = join(import.meta.dirname, '../src/tools')

const countToolFiles = (dir: string): number =>
  readdirSync(dir, { withFileTypes: true }).reduce(
    (total, entry) => total + (entry.isDirectory() ? countToolFiles(join(dir, entry.name)) : Number(entry.name.endsWith('.tool.ts'))),
    0,
  )

const DEV_TOOLS = [
  'obsidian_dev_cdp',
  'obsidian_dev_console',
  'obsidian_dev_css',
  'obsidian_dev_debug',
  'obsidian_dev_dom',
  'obsidian_dev_errors',
  'obsidian_dev_mobile',
  'obsidian_dev_screenshot',
  'obsidian_dev_startup',
  'obsidian_devtools',
  'obsidian_reload_plugin',
]

const LIFECYCLE_TOOLS = ['obsidian_sync_toggle', 'obsidian_plugins_restrict', 'obsidian_reload_vault', 'obsidian_restart_app']

const registeredToolNames = (env: NodeJS.ProcessEnv = {}): string[] => {
  const registerTool = vi.spyOn(McpServer.prototype, 'registerTool').mockImplementation(() => undefined as never)
  createServer(env)
  const names = registerTool.mock.calls.map(([name]) => name)
  registerTool.mockRestore()
  return names
}

const packageVersion = (): string =>
  JSON.parse(readFileSync(join(import.meta.dirname, '../package.json'), 'utf8')).version

describe('createServer', () => {
  it('announces the version of package.json to its clients', async () => {
    const [clientTransport, serverTransport] = InMemoryTransport.createLinkedPair()
    const client = new Client({ name: 'test-client', version: '0.0.0' })

    await Promise.all([createServer({}).connect(serverTransport), client.connect(clientTransport)])

    expect(client.getServerVersion()).toMatchObject({ name: 'obsidian-cli-mcp', version: packageVersion() })
    await client.close()
  })

  it('registers every tool file exactly once when the dev tools are enabled', () => {
    const names = registeredToolNames({ OBSIDIAN_ENABLE_DEV_TOOLS: '1' })

    expect(new Set(names).size).toBe(names.length)
    expect(names).toHaveLength(countToolFiles(TOOLS_DIR))
  })

  it('registers every tool file except the dev and lifecycle tools by default', () => {
    const names = registeredToolNames()

    expect(new Set(names).size).toBe(names.length)
    expect(names).toHaveLength(
      countToolFiles(TOOLS_DIR) - countToolFiles(join(TOOLS_DIR, 'dev')) - countToolFiles(join(TOOLS_DIR, 'lifecycle')),
    )
  })

  it('does not register any dev tool by default', () => {
    const names = registeredToolNames()

    expect(DEV_TOOLS.filter((tool) => names.includes(tool))).toEqual([])
  })

  it('registers the dev tools when OBSIDIAN_ENABLE_DEV_TOOLS is 1', () => {
    expect(registeredToolNames({ OBSIDIAN_ENABLE_DEV_TOOLS: '1' })).toEqual(expect.arrayContaining(DEV_TOOLS))
  })

  it.each(['0', 'true', ''])('does not register the dev tools when OBSIDIAN_ENABLE_DEV_TOOLS is %j', (value) => {
    const names = registeredToolNames({ OBSIDIAN_ENABLE_DEV_TOOLS: value })

    expect(DEV_TOOLS.filter((tool) => names.includes(tool))).toEqual([])
  })

  it('does not register any app lifecycle tool by default', () => {
    const names = registeredToolNames()

    expect(LIFECYCLE_TOOLS.filter((tool) => names.includes(tool))).toEqual([])
  })

  it('registers the app lifecycle tools with the same OBSIDIAN_ENABLE_DEV_TOOLS opt-in', () => {
    expect(registeredToolNames({ OBSIDIAN_ENABLE_DEV_TOOLS: '1' })).toEqual(expect.arrayContaining(LIFECYCLE_TOOLS))
  })

  it.each(['0', 'true', ''])('does not register the app lifecycle tools when OBSIDIAN_ENABLE_DEV_TOOLS is %j', (value) => {
    const names = registeredToolNames({ OBSIDIAN_ENABLE_DEV_TOOLS: value })

    expect(LIFECYCLE_TOOLS.filter((tool) => names.includes(tool))).toEqual([])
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
