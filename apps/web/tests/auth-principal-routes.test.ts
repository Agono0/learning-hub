/**
 * The web side of owner identity (L5), against an isolated temp database: pairing over HTTP,
 * the session cookie, CSRF, the in-process mark, and the rule that a header can never stand in for
 * identity. The pure decisions are tested in packages/core; here it is the transport.
 */
import { mkdtempSync, readFileSync, readdirSync, statSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { beforeAll, describe, expect, it } from 'vitest'

process.env.LEARNING_HUB_DB = join(mkdtempSync(join(tmpdir(), 'lh-auth-routes-')), 'api.db')

let pair: typeof import('@/server/handlers/auth/pair/route')
let setup: typeof import('@/server/handlers/auth/setup/route')
let auth: typeof import('@/lib/auth')
let mark: typeof import('@/lib/in-process-mark')
let dbm: typeof import('@learning-hub/db')

beforeAll(async () => {
  dbm = await import('@learning-hub/db')
  pair = await import('@/server/handlers/auth/pair/route')
  setup = await import('@/server/handlers/auth/setup/route')
  auth = await import('@/lib/auth')
  mark = await import('@/lib/in-process-mark')
  await dbm.initDb({ path: process.env.LEARNING_HUB_DB })
})

const URL_ = 'http://localhost:3000/api/auth/pair'
const post = (body: unknown, headers: Record<string, string> = {}) =>
  new Request(URL_, {
    method: 'POST',
    headers: {
      host: 'localhost:3000',
      'sec-fetch-site': 'same-origin',
      'content-type': 'application/json',
      ...headers,
    },
    body: JSON.stringify(body),
  })

describe('cookie and header parsing', () => {
  it('reads one cookie and survives junk', () => {
    expect(auth.readCookie('a=1; lh_session=tok%2Bx; b=2', 'lh_session')).toBe('tok+x')
    expect(auth.readCookie('lh_session=%E0%A4%A', 'lh_session')).toBeNull()
    expect(auth.readCookie(null, 'lh_session')).toBeNull()
    expect(auth.readBearer('Bearer abc')).toBe('abc')
    expect(auth.readBearer('Basic abc')).toBeNull()
  })
})

describe('isSameOriginWrite', () => {
  const base = { host: 'localhost:3000', origin: null, secFetchSite: null }
  it('lets reads through and checks writes', () => {
    expect(auth.isSameOriginWrite({ ...base, method: 'GET' })).toBe(true)
    expect(auth.isSameOriginWrite({ ...base, method: 'POST', secFetchSite: 'same-origin' })).toBe(
      true,
    )
    expect(auth.isSameOriginWrite({ ...base, method: 'POST', secFetchSite: 'cross-site' })).toBe(
      false,
    )
    expect(auth.isSameOriginWrite({ ...base, method: 'POST', secFetchSite: 'same-site' })).toBe(
      false,
    )
    expect(
      auth.isSameOriginWrite({ ...base, method: 'POST', origin: 'http://localhost:3000' }),
    ).toBe(true)
    expect(auth.isSameOriginWrite({ ...base, method: 'POST', origin: 'http://evil.test' })).toBe(
      false,
    )
    expect(auth.isSameOriginWrite({ ...base, method: 'POST' })).toBe(false)
    expect(auth.isSameOriginWrite({ ...base, method: 'POST', origin: 'not a url' })).toBe(false)
  })
})

describe('no owner yet', () => {
  it('reports it, issues nothing, and refuses every credential', async () => {
    const status = await (await pair.GET(new Request(URL_), { params: Promise.resolve({}) })).json()
    expect(status).toEqual({ ownerInitialized: false })
    const bad = await pair.POST(post({ secret: `lhp_${'A'.repeat(43)}` }), {
      params: Promise.resolve({}),
    })
    expect(bad.status).toBe(400)
    expect(bad.headers.get('set-cookie')).toBeNull()
    const r = auth.resolvePrincipal(new Request('http://localhost:3000/api/x'))
    expect(r).toMatchObject({ ok: false, refusal: 'no_credentials' })
  })

  it('a header or query that names an actor is never identity', () => {
    const req = new Request('http://localhost:3000/api/x?actorId=local', {
      headers: { 'x-actor-id': 'local', 'x-forwarded-for': '127.0.0.1', 'x-lh-in-process': '1' },
    })
    expect(auth.resolvePrincipal(req)).toMatchObject({ ok: false, refusal: 'no_credentials' })
    expect(() => auth.requirePrincipal(req)).toThrowError()
  })
})

describe('pairing over HTTP', () => {
  let cookie = ''
  let actorId = ''
  it('a same-origin POST with the secret makes the owner and sets a hardened cookie', async () => {
    const issued = dbm.issuePairing({ owner: { mode: 'fresh' }, issuedVia: 'cli' })
    const res = await pair.POST(post({ secret: issued.secret, deviceLabel: 'Test browser' }), {
      params: Promise.resolve({}),
    })
    expect(res.status).toBe(201)
    const setCookie = res.headers.get('set-cookie')!
    expect(setCookie).toMatch(/^lh_session=lhs_/)
    expect(setCookie).toMatch(/HttpOnly/)
    expect(setCookie).toMatch(/SameSite=Strict/)
    expect(setCookie).not.toMatch(/Secure/)
    cookie = setCookie.split(';')[0]!
    actorId = (await res.json()).actorId
    expect(actorId).toMatch(/^owner_/)
  })

  it('the cookie resolves on a read, and requirePrincipal returns the principal', () => {
    const req = new Request('http://localhost:3000/api/x', {
      headers: { cookie, host: 'localhost:3000' },
    })
    const p = auth.requirePrincipal(req)
    expect(p).toMatchObject({ actorId, via: 'session', capabilities: ['*'] })
    expect(() => auth.assertClaim(p, actorId)).not.toThrow()
    expect(() => auth.assertClaim(p, 'local')).toThrowError()
  })

  it('refuses an absent claim only where the call site requires one', () => {
    const req = new Request('http://localhost:3000/api/x', {
      headers: { cookie, host: 'localhost:3000' },
    })
    const p = auth.requirePrincipal(req)
    // The sites whose schema already demands the field say so at the call site; the rule survives
    // the field becoming optional, and an absent claim is then a refusal rather than "no claim".
    expect(() => auth.assertClaim(p, undefined)).not.toThrow()
    expect(() => auth.assertClaim(p, '')).not.toThrow()
    expect(() => auth.assertClaim(p, undefined, { required: true })).toThrowError()
    expect(() => auth.assertClaim(p, '', { required: true })).toThrowError()
    expect(() => auth.assertClaim(p, actorId, { required: true })).not.toThrow()
  })

  it('a cross-site write with a valid cookie is refused', () => {
    const req = new Request('http://localhost:3000/api/x', {
      method: 'POST',
      headers: {
        cookie,
        host: 'localhost:3000',
        origin: 'http://evil.test',
        'sec-fetch-site': 'cross-site',
      },
    })
    expect(auth.resolvePrincipal(req)).toMatchObject({ ok: false, refusal: 'csrf' })
    expect(() => auth.requirePrincipal(req)).toThrowError(/Cross-site/)
  })

  it('a second pairing is refused for good, and a cross-site pairing POST is refused first', async () => {
    const res = await pair.POST(post({ secret: `lhp_${'B'.repeat(43)}` }), {
      params: Promise.resolve({}),
    })
    expect(res.status).toBe(409)
    await expect(
      pair.POST(post({ secret: 'x'.repeat(20) }, { 'sec-fetch-site': 'cross-site' }), {
        params: Promise.resolve({}),
      }),
    ).resolves.toMatchObject({ status: 403 })
    expect(() => dbm.issuePairing({ owner: { mode: 'fresh' }, issuedVia: 'cli' })).toThrow()
  })

  it('a cookie planted for a revoked session stops working on the next request', () => {
    dbm.db.update(dbm.userSessions).set({ revokedAt: new Date().toISOString() }).run()
    const req = new Request('http://localhost:3000/api/x', {
      headers: { cookie, host: 'localhost:3000' },
    })
    expect(auth.resolvePrincipal(req)).toMatchObject({ ok: false, refusal: 'session_revoked' })
  })
})

describe('the in-process mark', () => {
  it('cannot be set outside a worker scope, and setup answers 403 to a network request', async () => {
    expect(() => mark.markInProcess(new Request('http://hub.local/x'))).toThrow(/hub worker/)
    const res = await setup.POST(
      new Request('http://localhost:3000/api/auth/setup', {
        method: 'POST',
        headers: { 'content-type': 'application/json', 'x-lh-in-process': '1' },
        body: '{}',
      }),
      { params: Promise.resolve({}) },
    )
    expect(res.status).toBe(403)
  })

  it('inside a worker scope a marked request is the device owner (and only that request object)', () => {
    class FakeWorkerScope {}
    const g = globalThis as Record<string, unknown>
    const prevScope = g.WorkerGlobalScope
    const prevProto = Object.getPrototypeOf(globalThis)
    g.WorkerGlobalScope = FakeWorkerScope
    Object.setPrototypeOf(globalThis, FakeWorkerScope.prototype)
    try {
      const a = mark.markInProcess(new Request('http://hub.local/api/x'))
      const b = new Request('http://hub.local/api/x')
      expect(mark.isInProcess(a)).toBe(true)
      expect(mark.isInProcess(b)).toBe(false)
      expect(mark.isInProcess(new Request(a))).toBe(false)
    } finally {
      Object.setPrototypeOf(globalThis, prevProto)
      g.WorkerGlobalScope = prevScope
    }
  })
})

describe('boundary guard', () => {
  function walk(dir: string, out: string[] = []): string[] {
    for (const name of readdirSync(dir)) {
      const p = join(dir, name)
      if (statSync(p).isDirectory()) walk(p, out)
      else if (/\.(ts|tsx)$/.test(name)) out.push(p)
    }
    return out
  }
  it('only the hub worker may import markInProcess', () => {
    const root = join(__dirname, '..')
    const offenders = [...walk(join(root, 'app')), ...walk(join(root, 'src'))]
      .filter((f) => !f.endsWith('in-process-mark.ts') && !f.endsWith(join('hub', 'worker.ts')))
      .filter((f) => /\bmarkInProcess\b/.test(readFileSync(f, 'utf8')))
    expect(offenders).toEqual([])
  })
})
