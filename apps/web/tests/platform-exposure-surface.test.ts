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

const call = async () => {
  const res = await route.GET(
    new Request('http://localhost/api/diagnostics/platform-server', { headers: ownerHeaders() }),
  )
  return (await res.json()) as {
    probes: {
      exposure: { exposed: boolean; warning: string | null; hasToken: boolean }
      boot: { dbPath: string; line: string }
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

  it('names the database the process opened', async () => {
    const body = await call()
    expect(body.probes.boot.dbPath).toBe(DB)
    expect(body.probes.boot.line).toBe(`[server] db: ${DB}`)
  })
})
