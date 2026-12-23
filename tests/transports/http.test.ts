import { afterEach, describe, expect, it, vi } from 'vitest'
import type { AddressInfo } from 'node:net'
import type { FastifyInstance } from 'fastify'
import { McpServer } from '@modelcontextprotocol/sdk/server/mcp.js'
import { startHttpTransport } from '../../src/transports/http.js'

describe('HTTP transport', () => {
  let app: FastifyInstance | undefined

  afterEach(async () => {
    await app?.close()
    app = undefined
    vi.restoreAllMocks()
  })

  const start = async (host?: string): Promise<AddressInfo> => {
    vi.spyOn(console, 'error').mockImplementation(() => undefined)
    app = await startHttpTransport(new McpServer({ name: 'test', version: '0.0.0' }), 0, host)
    return app.server.address() as AddressInfo
  }

  it('listens on the loopback interface only by default', async () => {
    expect((await start()).address).toBe('127.0.0.1')
  })

  it('listens where it is told to, so exposing it is a deliberate choice', async () => {
    expect((await start('0.0.0.0')).address).toBe('0.0.0.0')
  })

  it('says which address it listens on', async () => {
    const log = vi.spyOn(console, 'error').mockImplementation(() => undefined)
    app = await startHttpTransport(new McpServer({ name: 'test', version: '0.0.0' }), 0)
    const { port } = app.server.address() as AddressInfo

    expect(log).toHaveBeenCalledWith(`MCP HTTP server listening on 127.0.0.1:${port}`)
  })
})
