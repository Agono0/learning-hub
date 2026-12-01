/**
 * The route error log (spec 27.101, ENC-1000): a route that throws is logged as the five fields and a
 * result code, and the error's message, which can echo a request body, never reaches the log.
 */
import { describe, expect, it, vi } from 'vitest'
import { withRoute } from '@/lib/api'
import { LOG_FIELDS } from '@learning-hub/core/vault/logs'

describe('withRoute error logging', () => {
  it('logs the five fields and a code, never the message', async () => {
    const spy = vi.spyOn(console, 'error').mockImplementation(() => undefined)
    const handler = withRoute(async () => {
      throw Object.assign(new Error('body was {"secret":"hunter2"}'), { code: 'vault_locked' })
    })
    const res = await handler(new Request('http://localhost/api/vault/thing'))
    expect(res.status).toBe(500)
    const logged = spy.mock.calls.flat().join(' ')
    expect(logged).toContain('vault_locked')
    expect(logged).not.toContain('hunter2')
    const json = JSON.parse(
      String(spy.mock.calls[0].find((part) => typeof part === 'string' && part.startsWith('{'))),
    )
    expect(Object.keys(json).sort()).toEqual([...LOG_FIELDS].sort())
    spy.mockRestore()
  })
})
