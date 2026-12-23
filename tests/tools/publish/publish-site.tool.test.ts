import { vi, describe, it, expect, beforeEach } from 'vitest'
import type { ObsidianCliService } from '../../../src/services/obsidian-cli.service.js'
import { publishSiteHandler, registerPublishSiteTool } from '../../../src/tools/publish/publish-site.tool.js'

const makeCli = () => ({ run: vi.fn() }) as unknown as ObsidianCliService

describe('publishSiteHandler', () => {
  let cli: ObsidianCliService

  beforeEach(() => { cli = makeCli() })

  it('calls CLI publish:site command', async () => {
    vi.mocked(cli.run).mockResolvedValueOnce('')

    await publishSiteHandler({ vault: 'MyVault' }, cli)

    expect(cli.run).toHaveBeenCalledWith('publish:site', { vault: 'MyVault' })
  })

  it('returns the CLI output as text content', async () => {
    vi.mocked(cli.run).mockResolvedValueOnce('my-site (id: abc123)')

    const result = await publishSiteHandler({ vault: undefined }, cli)

    expect(result).toEqual({ content: [{ type: 'text', text: 'my-site (id: abc123)' }] })
  })

  it('returns a placeholder text when the CLI prints nothing', async () => {
    vi.mocked(cli.run).mockResolvedValueOnce('')

    const result = await publishSiteHandler({ vault: undefined }, cli)

    expect(result).toEqual({ content: [{ type: 'text', text: 'No publish site configured.' }] })
  })

  it('returns isError:true when the Publish core plugin is disabled', async () => {
    vi.mocked(cli.run).mockResolvedValueOnce('Error: Command "publish:site" not found.')

    const result = await publishSiteHandler({ vault: undefined }, cli)

    expect(result).toEqual({ isError: true, content: [{ type: 'text', text: 'Error: Command "publish:site" not found.' }] })
  })

  it('returns isError:true when CLI throws', async () => {
    vi.mocked(cli.run).mockRejectedValueOnce(new Error('CLI error'))

    const result = await publishSiteHandler({ vault: undefined }, cli)

    expect(result).toEqual({ isError: true, content: [{ type: 'text', text: 'CLI error' }] })
  })
})

describe('registerPublishSiteTool', () => {
  const register = () => {
    const server = { registerTool: vi.fn() }
    registerPublishSiteTool(server as never, makeCli())
    return server
  }

  it('registers tool with name obsidian_publish_site', () => {
    expect(register().registerTool).toHaveBeenCalledWith('obsidian_publish_site', expect.objectContaining({ title: 'Publish Site' }), expect.any(Function))
  })

  it('mentions the required core plugin in the description', () => {
    expect(register().registerTool.mock.calls[0][1].description).toContain('Publish core plugin')
  })
})
