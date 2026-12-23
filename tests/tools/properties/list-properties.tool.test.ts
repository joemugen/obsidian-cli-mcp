import { vi, describe, it, expect, beforeEach } from 'vitest'
import { ZodError } from 'zod'
import type { ObsidianCliService } from '../../../src/services/obsidian-cli.service.js'
import { listPropertiesHandler, registerListPropertiesTool } from '../../../src/tools/properties/list-properties.tool.js'
import { callRegisteredTool } from '../../helpers/call-registered-tool.js'

const makeCli = () => ({ run: vi.fn() }) as unknown as ObsidianCliService

describe('listPropertiesHandler', () => {
  let cli: ObsidianCliService

  beforeEach(() => { cli = makeCli() })

  it('calls CLI properties command', async () => {
    vi.mocked(cli.run).mockResolvedValueOnce('tags:\nstatus:')

    await listPropertiesHandler({ file: undefined, path: undefined, vault: undefined }, cli)

    expect(cli.run).toHaveBeenCalledWith('properties', { file: undefined, path: undefined, vault: undefined })
  })

  it('returns isError:true when CLI throws', async () => {
    vi.mocked(cli.run).mockRejectedValueOnce(new Error('error'))

    const result = await listPropertiesHandler({ file: undefined, path: undefined, vault: undefined }, cli)

    expect(result.isError).toBe(true)
  })
})

describe('registerListPropertiesTool', () => {
  it('registers tool with name obsidian_list_properties', () => {
    const server = { registerTool: vi.fn() }
    registerListPropertiesTool(server as never, makeCli())
    expect(server.registerTool).toHaveBeenCalledWith('obsidian_list_properties', expect.objectContaining({ title: 'List Properties' }), expect.any(Function))
  })

  it('forwards the output options to the CLI', async () => {
    const cli = await callRegisteredTool(registerListPropertiesTool, { name: 'status', total: true, counts: true, active: true, sort: 'count', format: 'yaml' })

    expect(cli.run).toHaveBeenCalledWith('properties', expect.objectContaining({ name: 'status', total: true, counts: true, active: true, sort: 'count', format: 'yaml' }))
  })

  it('rejects a sort value the CLI does not accept', async () => {
    await expect(callRegisteredTool(registerListPropertiesTool, { name: 'status', total: true, counts: true, active: true, sort: 'name', format: 'yaml' })).rejects.toThrow(ZodError)
  })

  it('rejects a format value the CLI does not accept', async () => {
    await expect(callRegisteredTool(registerListPropertiesTool, { name: 'status', total: true, counts: true, active: true, sort: 'count', format: 'xml' })).rejects.toThrow(ZodError)
  })
})
