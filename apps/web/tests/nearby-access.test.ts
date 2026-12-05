/**
 * The nearby access seam (spec 26-local-sync): every nearby route goes through
 * `handlers/nearby/access.ts`, the local mode is explicit, and a caller that arrives with
 * credentials this build cannot verify is refused instead of being treated as the local owner.
 */
import { mkdtempSync, readdirSync, readFileSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { describe, expect, it } from 'vitest'

const NEARBY_DIR = join(__dirname, '../src/server/handlers/nearby')

/** Every nearby route module (access.ts is the seam itself, not a route). */
function routeFiles(): string[] {
  return readdirSync(NEARBY_DIR, { withFileTypes: true })
    .filter((entry) => entry.isDirectory())
    .map((entry) => join(NEARBY_DIR, entry.name, 'route.ts'))
    .filter((path) => {
      try {
        readFileSync(path)
        return true
      } catch {
        return false
      }
    })
}

process.env.LEARNING_HUB_DB = join(mkdtempSync(join(tmpdir(), 'lh-nearby-access-')), 't.db')

describe('nearby access seam', () => {
  it('has at least the pairing and peers routes', () => {
    const names = routeFiles().map((path) => path.split('/').at(-2))
    expect(names).toContain('pairing')
    expect(names).toContain('peers')
  })

  it('every nearby route imports the guard and calls it once per exported method', () => {
    for (const path of routeFiles()) {
      const source = readFileSync(path, 'utf8')
      const label = path.split('/').at(-2)
      expect(source, `${label} imports requirePrincipal`).toMatch(
        /import \{[^}]*requirePrincipal[^}]*\} from '\.\.\/access'/,
      )
      const methods = source.match(/export const (GET|POST|PUT|PATCH|DELETE)\b/g) ?? []
      expect(methods.length, `${label} exports at least one method`).toBeGreaterThan(0)
      const calls = source.match(/requirePrincipal\(req\)/g) ?? []
      expect(calls.length, `${label} calls the guard in every method`).toBe(methods.length)
    }
  })

  it('refuses a caller with no principal, whichever nearby route it asks', async () => {
    const { requirePrincipal } = await import('@/server/handlers/nearby/access')
    expect(() => requirePrincipal(new Request('http://localhost/api/nearby/peers'))).toThrowError(
      /principal|sign/i,
    )
    for (const name of ['pairing', 'peers', 'session', 'events']) {
      const mod = (await import(`@/server/handlers/nearby/${name}/route`)) as {
        GET: (req: Request) => Promise<Response>
      }
      const res = await mod.GET(new Request(`http://localhost/api/nearby/${name}`))
      expect(res.status, `GET /api/nearby/${name} anonymous`).toBe(401)
    }
  })

  it('refuses a bearer key it does not know', async () => {
    const peers = await import('@/server/handlers/nearby/peers/route')
    const res = await peers.GET(
      new Request('http://localhost/api/nearby/peers', {
        headers: { authorization: 'Bearer something' },
      }),
    )
    expect(res.status).toBe(401)
  })

  it('answers the owner with their own actor id', async () => {
    const { requirePrincipal } = await import('@/server/handlers/nearby/access')
    const { ownerHeaders } = await import('./helpers/principal')
    const got = requirePrincipal(
      new Request('http://localhost/api/nearby/peers', { headers: ownerHeaders() }),
    )
    expect(got.principalId.length).toBeGreaterThan(0)
    expect(got.principalId).not.toBe('local')
  })
})
