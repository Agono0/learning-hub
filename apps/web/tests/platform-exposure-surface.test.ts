/**
 * The diagnostics screen answers two questions about the process itself, and both were rules
 * nothing rendered: whether this bind is reachable from another machine, with the warning it
 * prints, and which database the process opened.
 *
 * The handler is called with a widened bind and no token, which is exactly the state the warning
 * exists for, then with loopback, where the warning cannot fire.
 */
import { mkdtempSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { beforeAll, afterEach, describe, expect, it } from 'vitest'
import { ownerHeaders } from './helpers/principal'

const DB = join(mkdtempSync(join(tmpdir(), 'lh-exposure-surface-')), 'db.sqlite')
process.env.LEARNING_HUB_DB = DB

let route: typeof import('@/server/handlers/diagnostics/platform-server/route')

beforeAll(async () => {
  route = await import('@/server/handlers/diagnostics/platform-server/route')
})

const saved = { ...process.env }
afterEach(() => {
  process.env = { ...saved }
})

const call = async (query = '') => {
  const res = await route.GET(
    new Request(`http://localhost/api/diagnostics/platform-server${query}`, {
      headers: ownerHeaders(),
    }),
  )
  return (await res.json()) as {
    probes: {
      exposure: { exposed: boolean; warning: string | null; hasToken: boolean }
      boot: { dbPath: string; line: string }
      digest: { filter: { subscriber: string | null; reason: string | null; matched: number } }
      systemRoute: { method: string; path: string; isSystem: boolean; publicWithoutToken: boolean }
      push: { logLine: string }
    }
  }
}

describe('the process questions on the diagnostics surface', () => {
  it('prints the exposed-bind warning for a widened bind with no token', async () => {
    process.env.LEARNING_HUB_HOST = '0.0.0.0'
    process.env.LEARNING_HUB_PORT = '4123'
    process.env.LEARNING_HUB_ALLOW_UNAUTHENTICATED = '1'
    delete process.env.LEARNING_HUB_API_TOKEN
    const body = await call()
    expect(body.probes.exposure.exposed).toBe(true)
    expect(body.probes.exposure.hasToken).toBe(false)
    expect(body.probes.exposure.warning).toContain('WARNING')
    expect(body.probes.exposure.warning).toContain('anyone who can reach this port')
  })

  it('says the warning cannot fire on a loopback bind', async () => {
    process.env.LEARNING_HUB_HOST = '127.0.0.1'
    process.env.LEARNING_HUB_PORT = '4124'
    delete process.env.LEARNING_HUB_API_TOKEN
    const body = await call()
    expect(body.probes.exposure.exposed).toBe(false)
    expect(body.probes.exposure.warning).toBeNull()
  })

  it('shows a subscriber skipped by its own filter, not only by event type', async () => {
    const body = await call()
    expect(body.probes.digest.filter.reason).toBe('rejected-by-filter')
    expect(body.probes.digest.filter.matched).toBe(0)
    expect(body.probes.digest.filter.subscriber).toContain('critical')
  })

  it('answers whether the asked path is a system route, and writes the push log line', async () => {
    const api = await call()
    expect(api.probes.systemRoute.isSystem).toBe(false)
    expect(api.probes.push.logLine).toBe('[digest] push sent to 1 device(s)')

    const healthz = await call('?path=/healthz&method=GET')
    expect(healthz.probes.systemRoute.isSystem).toBe(true)
    expect(healthz.probes.systemRoute.publicWithoutToken).toBe(true)
  })

  it('names the database the process opened', async () => {
    const body = await call()
    expect(body.probes.boot.dbPath).toBe(DB)
    expect(body.probes.boot.line).toBe(`[server] db: ${DB}`)
  })
})
