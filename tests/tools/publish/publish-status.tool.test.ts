import { vi, describe, it, expect, beforeEach } from 'vitest'
import type { ObsidianCliService } from '../../../src/services/obsidian-cli.service.js'
import { publishStatusHandler, registerPublishStatusTool } from '../../../src/tools/publish/publish-status.tool.js'

const makeCli = () => ({ run: vi.fn() }) as unknown as ObsidianCliService

describe('publishStatusHandler', () => {
  let cli: ObsidianCliService

  beforeEach(() => { cli = makeCli() })

  it('calls CLI publish:status command', async () => {
    vi.mocked(cli.run).mockResolvedValueOnce('')

    await publishStatusHandler({ vault: 'MyVault' }, cli)

    expect(cli.run).toHaveBeenCalledWith('publish:status', { vault: 'MyVault' })
  })

  it('returns the CLI output as text content', async () => {
    vi.mocked(cli.run).mockResolvedValueOnce('2 changed')

    const result = await publishStatusHandler({ vault: undefined }, cli)

    expect(result).toEqual({ content: [{ type: 'text', text: '2 changed' }] })
  })

  it('returns a placeholder text when the CLI prints nothing', async () => {
    vi.mocked(cli.run).mockResolvedValueOnce('')

    const result = await publishStatusHandler({ vault: undefined }, cli)

    expect(result).toEqual({ content: [{ type: 'text', text: 'Nothing to publish.' }] })
  })

  it('returns isError:true when the Publish core plugin is disabled', async () => {
    vi.mocked(cli.run).mockResolvedValueOnce('Error: Command "publish:status" not found.')

    const result = await publishStatusHandler({ vault: undefined }, cli)

    expect(result).toEqual({ isError: true, content: [{ type: 'text', text: 'Error: Command "publish:status" not found.' }] })
  })

  it('returns isError:true when CLI throws', async () => {
    vi.mocked(cli.run).mockRejectedValueOnce(new Error('CLI error'))

    const result = await publishStatusHandler({ vault: undefined }, cli)

    expect(result).toEqual({ isError: true, content: [{ type: 'text', text: 'CLI error' }] })
  })
})

describe('registerPublishStatusTool', () => {
  const register = () => {
    const server = { registerTool: vi.fn() }
    registerPublishStatusTool(server as never, makeCli())
    return server
  }

  it('registers tool with name obsidian_publish_status', () => {
    expect(register().registerTool).toHaveBeenCalledWith('obsidian_publish_status', expect.objectContaining({ title: 'Publish Status' }), expect.any(Function))
  })

  it('mentions the required core plugin in the description', () => {
    expect(register().registerTool.mock.calls[0][1].description).toContain('Publish core plugin')
  })
})
