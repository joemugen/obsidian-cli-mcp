import { vi, describe, it, expect } from 'vitest'
import type { McpServer } from '@modelcontextprotocol/sdk/server/mcp.js'
import type { ObsidianCliService } from '../src/services/obsidian-cli.service.js'
import { registerOptInToolGroups, type OptInToolGroup } from '../src/opt-in-tool-groups.js'

const server = {} as McpServer
const cli = {} as ObsidianCliService

const makeGroup = (envVar: string): OptInToolGroup => ({ envVar, register: vi.fn() })

describe('registerOptInToolGroups', () => {
  it('does not register a group whose env var is absent', () => {
    const group = makeGroup('OBSIDIAN_ENABLE_X')

    registerOptInToolGroups(server, cli, [group], {})

    expect(group.register).not.toHaveBeenCalled()
  })

  it('registers a group with the server and the CLI when its env var is "1"', () => {
    const group = makeGroup('OBSIDIAN_ENABLE_X')

    registerOptInToolGroups(server, cli, [group], { OBSIDIAN_ENABLE_X: '1' })

    expect(group.register).toHaveBeenCalledExactlyOnceWith(server, cli)
  })

  it.each(['0', 'true', 'yes', ''])('does not register a group whose env var is %j', (value) => {
    const group = makeGroup('OBSIDIAN_ENABLE_X')

    registerOptInToolGroups(server, cli, [group], { OBSIDIAN_ENABLE_X: value })

    expect(group.register).not.toHaveBeenCalled()
  })

  it('enables each group independently', () => {
    const enabled = makeGroup('OBSIDIAN_ENABLE_A')
    const disabled = makeGroup('OBSIDIAN_ENABLE_B')

    registerOptInToolGroups(server, cli, [enabled, disabled], { OBSIDIAN_ENABLE_A: '1' })

    expect(enabled.register).toHaveBeenCalledOnce()
    expect(disabled.register).not.toHaveBeenCalled()
  })
})
