/**
 * The headless server's error envelope is core's envelope.
 *
 * `apps/server/src/http.ts` writes to a socket; the rules it writes with live in
 * `@learning-hub/core/platform-server/http`, and this is the tie: the four cases a client can see
 * (an API error's own status, a missing card, a validation failure, and everything else) plus the
 * one that must never leak - an error that carries a status but is not an API error.
 */
import { describe, expect, it, vi } from 'vitest'
import { MAX_BODY_BYTES } from '@learning-hub/core/platform-server/http'
import { ApiError, jsonError, sendError } from '../../../apps/server/src/http'

function stubResponse() {
  const res = {
    status: 0,
    body: '',
    writableEnded: false,
    writeHead(status: number) {
      res.status = status
      return res
    },
    end(body: string) {
      res.body = body
      res.writableEnded = true
      return res
    },
  }
  return res
}

const envelope = (res: ReturnType<typeof stubResponse>) => JSON.parse(res.body) as unknown

describe('the server error envelope (PLAT-1774)', () => {
  it('gives an API error its own status, message and detail', () => {
    const res = stubResponse()
    sendError(res as never, new ApiError(409, 'already there', { id: 'x' }))
    expect(res.status).toBe(409)
    expect(envelope(res)).toEqual({ error: 'already there', detail: { id: 'x' } })
  })

  it('maps a missing card to 404 and a validation failure to 400, by class name', () => {
    const missing = stubResponse()
    sendError(
      missing as never,
      Object.assign(new Error('no such card'), { name: 'CardNotFoundError' }),
    )
    expect(missing.status).toBe(404)
    expect(envelope(missing)).toEqual({ error: 'no such card' })

    const invalid = stubResponse()
    sendError(invalid as never, Object.assign(new Error('bad input'), { name: 'ValidationError' }))
    expect(invalid.status).toBe(400)
    expect(envelope(invalid)).toEqual({ error: 'bad input' })
  })

  it('sanitizes anything else to 500 and logs the real error', () => {
    const log = vi.spyOn(console, 'error').mockImplementation(() => {})
    const res = stubResponse()
    sendError(res as never, new Error('ENOENT /home/user/.secret'))
    expect(res.status).toBe(500)
    expect(envelope(res)).toEqual({ error: 'Internal error' })
    expect(log).toHaveBeenCalled()
    log.mockRestore()
  })

  it('does not put a status-bearing non-API error on the wire', () => {
    // The copy this replaced treated any { status, message } as an API error, so a transport failure
    // carrying a status would have sent its own message - a host, a path or a query - to the client.
    const log = vi.spyOn(console, 'error').mockImplementation(() => {})
    const res = stubResponse()
    sendError(
      res as never,
      Object.assign(new Error('connect ECONNREFUSED 10.0.0.5:5432'), { status: 503 }),
    )
    expect(res.status).toBe(500)
    expect(JSON.stringify(envelope(res))).not.toContain('ECONNREFUSED')
    log.mockRestore()
  })

  it('omits detail when there is none, and keeps the 1 MiB body cap', () => {
    const res = stubResponse()
    jsonError(res as never, 400, 'nope')
    expect(envelope(res)).toEqual({ error: 'nope' })
    expect(MAX_BODY_BYTES).toBe(1024 * 1024)
  })
})
