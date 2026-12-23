import { vi, describe, it, expect, beforeEach } from 'vitest'
import { z } from 'zod'
import type { ObsidianCliService } from '../../../src/services/obsidian-cli.service.js'
import { folderInfoHandler, registerFolderInfoTool } from '../../../src/tools/vault/folder-info.tool.js'

const makeCli = () => ({ run: vi.fn() }) as unknown as ObsidianCliService

const registeredInputSchema = () => {
  const server = { registerTool: vi.fn() }
  registerFolderInfoTool(server as never, makeCli())
  return server.registerTool.mock.calls[0]![1].inputSchema as Record<string, z.ZodTypeAny>
}

describe('folderInfoHandler', () => {
  let cli: ObsidianCliService

  beforeEach(() => { cli = makeCli() })

  it('calls CLI folder command', async () => {
    vi.mocked(cli.run).mockResolvedValueOnce('path\tnotes\nfiles\t12')

    await folderInfoHandler({ path: 'notes', info: undefined, vault: undefined }, cli)

    expect(cli.run).toHaveBeenCalledWith('folder', { path: 'notes', info: undefined, vault: undefined })
  })

  it('passes the info filter to the CLI', async () => {
    vi.mocked(cli.run).mockResolvedValueOnce('12')

    await folderInfoHandler({ path: 'notes', info: 'files', vault: 'MyVault' }, cli)

    expect(cli.run).toHaveBeenCalledWith('folder', { path: 'notes', info: 'files', vault: 'MyVault' })
  })

  it('returns CLI output as text content', async () => {
    vi.mocked(cli.run).mockResolvedValueOnce('4096')

    const result = await folderInfoHandler({ path: 'notes', info: 'size', vault: undefined }, cli)

    expect(result).toEqual({ content: [{ type: 'text', text: '4096' }] })
  })

  it('returns isError:true when CLI throws', async () => {
    vi.mocked(cli.run).mockRejectedValueOnce(new Error('Folder not found'))

    const result = await folderInfoHandler({ path: 'missing', info: undefined, vault: undefined }, cli)

    expect(result).toEqual({ isError: true, content: [{ type: 'text', text: 'Folder not found' }] })
  })
})

describe('registerFolderInfoTool', () => {
  it('registers tool with name obsidian_folder_info', () => {
    const server = { registerTool: vi.fn() }
    registerFolderInfoTool(server as never, makeCli())
    expect(server.registerTool).toHaveBeenCalledWith('obsidian_folder_info', expect.objectContaining({ title: 'Folder Info' }), expect.any(Function))
  })

  it('rejects an empty path, which the CLI refuses', () => {
    expect(z.object(registeredInputSchema()).safeParse({ path: '' }).success).toBe(false)
  })

  it('accepts / as the path of the vault root', () => {
    expect(z.object(registeredInputSchema()).safeParse({ path: '/' }).success).toBe(true)
  })

  it('tells how to designate the vault root', () => {
    expect(registeredInputSchema()['path']!.description).toContain('Use "/" for the vault root')
  })
})
