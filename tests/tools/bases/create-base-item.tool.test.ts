import { vi, describe, it, expect, beforeEach } from 'vitest'
import type { ObsidianCliService } from '../../../src/services/obsidian-cli.service.js'
import { createBaseItemHandler, registerCreateBaseItemTool } from '../../../src/tools/bases/create-base-item.tool.js'
import { callRegisteredTool } from '../../helpers/call-registered-tool.js'

const makeCli = () => ({ run: vi.fn() }) as unknown as ObsidianCliService

describe('createBaseItemHandler', () => {
  let cli: ObsidianCliService

  beforeEach(() => { cli = makeCli() })

  it('calls CLI base:create command with required params', async () => {
    vi.mocked(cli.run).mockResolvedValueOnce('Item created')

    await createBaseItemHandler({ file: 'projects.base', path: undefined, view: undefined, name: 'New Project', content: undefined, vault: undefined, raw: undefined }, cli)

    expect(cli.run).toHaveBeenCalledWith('base:create', { file: 'projects.base', path: undefined, view: undefined, name: 'New Project', content: undefined, vault: undefined, raw: undefined })
  })

  it('passes view and content when provided', async () => {
    vi.mocked(cli.run).mockResolvedValueOnce('Item created')

    await createBaseItemHandler({ file: 'projects.base', path: undefined, view: 'table', name: 'New Project', content: '# New Project', vault: undefined, raw: undefined }, cli)

    expect(cli.run).toHaveBeenCalledWith('base:create', expect.objectContaining({ view: 'table', content: '# New Project' }))
  })

  it('returns isError:true when CLI throws', async () => {
    vi.mocked(cli.run).mockRejectedValueOnce(new Error('Base not found'))

    const result = await createBaseItemHandler({ file: 'missing.base', path: undefined, view: undefined, name: 'item', content: undefined, vault: undefined, raw: undefined }, cli)

    expect(result.isError).toBe(true)
  })

  it('passes raw to the CLI so backslashes are kept as typed', async () => {
    vi.mocked(cli.run).mockResolvedValueOnce('')

    await createBaseItemHandler({ file: 'projects.base', path: undefined, view: undefined, name: 'New Project', content: 'C:\\new \\theta', vault: undefined, raw: true }, cli)

    expect(cli.run).toHaveBeenCalledWith('base:create', expect.objectContaining({ raw: true }))
  })
})

describe('registerCreateBaseItemTool', () => {
  it('registers tool with name obsidian_create_base_item', () => {
    const server = { registerTool: vi.fn() }
    registerCreateBaseItemTool(server as never, makeCli())
    expect(server.registerTool).toHaveBeenCalledWith('obsidian_create_base_item', expect.objectContaining({ title: 'Create Base Item' }), expect.any(Function))
  })

  it('exposes an optional raw boolean in the input schema', () => {
    const server = { registerTool: vi.fn() }
    registerCreateBaseItemTool(server as never, makeCli())
    const { inputSchema } = server.registerTool.mock.calls[0][1]
    expect(inputSchema.raw.safeParse(true).success).toBe(true)
    expect(inputSchema.raw.safeParse(undefined).success).toBe(true)
    expect(inputSchema.raw.safeParse('yes').success).toBe(false)
    expect(inputSchema.raw.description).toContain('1.16')
  })
})

describe('obsidian_create_base_item UI options', () => {
  it('sends open and newtab to the CLI so the new item is shown in a new tab', async () => {
    const cli = await callRegisteredTool(registerCreateBaseItemTool, { file: 'projects.base', name: 'New Project', open: true, newtab: true })

    expect(cli.run).toHaveBeenCalledWith('base:create', { file: 'projects.base', name: 'New Project', open: true, newtab: true })
  })

  it('exposes open and newtab as optional booleans in the input schema', () => {
    const server = { registerTool: vi.fn() }
    registerCreateBaseItemTool(server as never, makeCli())
    const { inputSchema } = server.registerTool.mock.calls[0][1]
    expect(inputSchema.open.safeParse(true).success).toBe(true)
    expect(inputSchema.open.safeParse(undefined).success).toBe(true)
    expect(inputSchema.open.safeParse('yes').success).toBe(false)
    expect(inputSchema.newtab.safeParse(true).success).toBe(true)
    expect(inputSchema.newtab.safeParse(undefined).success).toBe(true)
    expect(inputSchema.newtab.safeParse('yes').success).toBe(false)
  })
})
