/**
 * The headless server (apps/server) has no principal. Its trust boundary is the bind address plus
 * the guard, and this suite pins that boundary so it cannot drift silently:
 *   - it listens on loopback unless a flag or env var widens it;
 *   - there is exactly one listener and every request passes through `withGuard`;
 *   - beyond loopback, without a token, no route answers (only GET /healthz).
 * See docs/api-server.md, "Trust boundary".
 */
import { readdirSync, readFileSync } from 'node:fs'
import path from 'node:path'
import { afterEach, describe, expect, it } from 'vitest'
import { loadConfig } from '../../../apps/server/src/config'
import { checkRequest } from '../../../packages/core/src/platform-server/verdict'
import type { GuardConfig } from '../../../apps/server/src/guard'
import { routes } from '../../../apps/server/src/routes'

const srcDir = path.resolve(__dirname, '../../../apps/server/src')
const sources = (): string[] => {
  const out: string[] = []
  const walk = (d: string) => {
    for (const e of readdirSync(d, { withFileTypes: true })) {
      const p = path.join(d, e.name)
      if (e.isDirectory()) walk(p)
      else if (p.endsWith('.ts')) out.push(p)
    }
  }
  walk(srcDir)
  return out
}

describe('apps/server trust boundary', () => {
  const saved = { host: process.env.LEARNING_HUB_HOST }
  afterEach(() => {
    if (saved.host === undefined) delete process.env.LEARNING_HUB_HOST
    else process.env.LEARNING_HUB_HOST = saved.host
  })

  it('listens on loopback by default and widens only on an explicit flag or env var', () => {
    delete process.env.LEARNING_HUB_HOST
    expect(loadConfig([]).host).toBe('127.0.0.1')
    expect(loadConfig(['--host', '0.0.0.0']).host).toBe('0.0.0.0')
    process.env.LEARNING_HUB_HOST = '192.168.1.5'
    expect(loadConfig([]).host).toBe('192.168.1.5')
  })

  it('has exactly one listener, and it serves dispatch only behind withGuard', () => {
    const listeners = sources().filter((f) =>
      /\.listen\(|createServer\(/.test(readFileSync(f, 'utf8')),
    )
    expect(listeners.map((f) => path.basename(f))).toEqual(['index.ts'])
    const index = readFileSync(path.join(srcDir, 'index.ts'), 'utf8')
    expect(index).toMatch(/createServer\(\s*withGuard\(/)
  })

  it('beyond loopback with no token, every route is refused with 401', () => {
    const exposed: GuardConfig = {
      allowedHosts: [],
      allowedOrigins: [],
      extensionIds: [],
      exposed: true,
    }
    expect(routes.length).toBeGreaterThan(0)
    for (const r of routes as Array<{ method: string; path?: string; pattern?: unknown }>) {
      const verdict = checkRequest(
        {
          method: r.method,
          host: '192.168.1.5:3300',
          origin: null,
          secFetchSite: null,
          authorization: null,
        },
        exposed,
      )
      expect(verdict, `${r.method} ${String(r.path ?? r.pattern)}`).toMatchObject({
        ok: false,
        status: 401,
      })
    }
  })
})
