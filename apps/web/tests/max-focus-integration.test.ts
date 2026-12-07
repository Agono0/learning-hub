/**
 * Max Focus handler integration tests (M2-04 / M2-29) — the settings-haptics
 * pattern: isolated temp database via LEARNING_HUB_DB, handlers driven with
 * real Requests. Covers start/status/extend/exit/history, the M2-03 lock
 * columns surfacing in the responses, the PIN gate (wrong PIN, missing PIN,
 * rate limit) and the reflection-gate conflict mapping.
 */
import { beforeAll, describe, expect, it, vi } from 'vitest'
import { mkdtempSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { eq } from 'drizzle-orm'
import { type PinVault } from '@learning-hub/core/focus-lock/pin'
import { createPinVault } from '@learning-hub/core/focus-lock/index'
import { ownerInit } from './helpers/principal'

const tempDbFile = join(mkdtempSync(join(tmpdir(), 'lh-max-focus-')), 'max-focus.db')
process.env.LEARNING_HUB_DB = tempDbFile

const json = (body: unknown) => ({
  method: 'POST',
  headers: { 'content-type': 'application/json' },
  body: JSON.stringify(body),
})
const url = (p: string) => `http://localhost${p}`

type Handlers = {
  max: typeof import('@/server/handlers/focus/max/route')
  exit: typeof import('@/server/handlers/focus/max/exit/route')
  extend: typeof import('@/server/handlers/focus/max/extend/route')
  history: typeof import('@/server/handlers/focus/max/history/route')
  db: typeof import('@learning-hub/db')
}

let H: Handlers
let vault: PinVault

beforeAll(async () => {
  vault = await createPinVault({ pin: '135790' }, { iterations: 1000 })
  H = {
    max: await import('@/server/handlers/focus/max/route'),
    exit: await import('@/server/handlers/focus/max/exit/route'),
    extend: await import('@/server/handlers/focus/max/extend/route'),
    history: await import('@/server/handlers/focus/max/history/route'),
    db: await import('@learning-hub/db'),
  }
})

/** Backdate the pending exit request so the reflection cooldown has elapsed. */
function backdateExitRequest(minutes: number): void {
  const db = H.db.getDb()
  db.update(H.db.focusSessions)
    .set({ exitRequestedAt: new Date(Date.now() - minutes * 60_000).toISOString() })
    .run()
}

describe('/api/focus/max — start & status', () => {
  it('reports an inactive lock with the M2-03 columns null before any session', async () => {
    const res = await H.max.GET(new Request(url('/api/focus/max'), ownerInit()))
    expect(res.status).toBe(200)
    const body = (await res.json()) as {
      ok: boolean
      lock: { active: boolean; state: string | null }
    }
    expect(body.ok).toBe(true)
    expect(body.lock.active).toBe(false)
    expect(body.lock.state).toBeNull()
  })

  it('POST starts a locked session stamped with the 4h hard cap and the tier', async () => {
    const res = await H.max.POST(
      new Request(
        url('/api/focus/max'),
        ownerInit(json({ minutes: 45, task: 'Thesis sprint', tier: 'owner' })),
      ),
    )
    expect(res.status).toBe(201)
    const body = (await res.json()) as {
      ok: boolean
      session: {
        state: string | null
        tier: string | null
        hardCapAt: string | null
        startedAt: string
      }
      lock: { state: string | null; tier: string | null; hardCapAt: string | null }
    }
    expect(body.ok).toBe(true)
    expect(body.session.state).toBe('locked')
    expect(body.session.tier).toBe('owner')
    const started = new Date(body.session.startedAt).getTime()
    expect(new Date(body.session.hardCapAt!).getTime()).toBe(started + 240 * 60_000)
    expect(body.lock.state).toBe('locked')
    expect(body.lock.tier).toBe('owner')
  })

  it('POST refuses a second concurrent session with 409', async () => {
    const res = await H.max.POST(
      new Request(url('/api/focus/max'), ownerInit(json({ minutes: 20 }))),
    )
    expect(res.status).toBe(409)
  })

  it('zod rejects out-of-band minutes at the boundary (rule 5)', async () => {
    const res = await H.max.POST(
      new Request(url('/api/focus/max'), ownerInit(json({ minutes: 5 }))),
    )
    expect(res.status).toBe(400)
  })

  it('GET status reflects the live lock with state/tier/hardCapAt', async () => {
    const res = await H.max.GET(new Request(url('/api/focus/max'), ownerInit()))
    const body = (await res.json()) as {
      lock: {
        active: boolean
        mode: string
        state: string | null
        tier: string | null
        hardCapAt: string | null
      }
    }
    expect(body.lock.active).toBe(true)
    expect(body.lock.mode).toBe('max')
    expect(body.lock.state).toBe('locked')
    expect(body.lock.tier).toBe('owner')
    expect(body.lock.hardCapAt).not.toBeNull()
  })
})

describe('/api/focus/max/extend', () => {
  it('moves the planned end and keeps the hard cap fixed', async () => {
    const before = await H.max.GET(new Request(url('/api/focus/max'), ownerInit()))
    const beforeLock = (await before.json()) as { lock: { endsAt: string; hardCapAt: string } }
    const res = await H.extend.POST(
      new Request(url('/api/focus/max/extend'), ownerInit(json({ extraMinutes: 30 }))),
    )
    expect(res.status).toBe(200)
    const body = (await res.json()) as { ok: boolean; lock: { endsAt: string; hardCapAt: string } }
    expect(body.ok).toBe(true)
    expect(new Date(body.lock.endsAt).getTime()).toBe(
      new Date(beforeLock.lock.endsAt).getTime() + 30 * 60_000,
    )
    expect(body.lock.hardCapAt).toBe(beforeLock.lock.hardCapAt)
  })

  it('rejects bad extend bodies at the boundary (rule 5)', async () => {
    const zero = await H.extend.POST(
      new Request(url('/api/focus/max/extend'), ownerInit(json({ extraMinutes: 0 }))),
    )
    expect(zero.status).toBe(400)
  })
})

describe('/api/focus/max/exit — PIN-gated early exit', () => {
  it('request triggers the cooldown and status shows it', async () => {
    const res = await H.exit.POST(
      new Request(url('/api/focus/max/exit'), ownerInit(json({ action: 'request' }))),
    )
    expect(res.status).toBe(200)
    const status = await H.max.GET(new Request(url('/api/focus/max'), ownerInit()))
    const body = (await status.json()) as { lock: { state: string | null; exitState: string } }
    expect(body.lock.exitState).toBe('cooldown')
    expect(body.lock.state).toBe('cooldown')
  })

  it('confirm without a PIN is a 400 boundary error', async () => {
    const res = await H.exit.POST(
      new Request(
        url('/api/focus/max/exit'),
        ownerInit(json({ action: 'confirm', reflection: 'a reflection that is long enough here' })),
      ),
    )
    expect(res.status).toBe(400)
    // LOK-502: the refusal carries a stable code next to the English message.
    expect(((await res.json()) as { code?: string }).code).toBe('pin_required')
  })

  it('confirm with the correct PIN mid-cooldown is a 409 reflection-gate conflict', async () => {
    const res = await H.exit.POST(
      new Request(
        url('/api/focus/max/exit'),
        ownerInit(
          json({
            action: 'confirm',
            reflection: 'a reflection that is long enough here',
            pin: '135790',
            vault,
          }),
        ),
      ),
    )
    expect(res.status).toBe(409)
    expect(((await res.json()) as { code?: string }).code).toBe('cooldown_active')
  })

  it('wrong PINs are 401 and rate-limit to 429 after five failures', async () => {
    backdateExitRequest(2) // cooldown elapsed; the gate now only blocks on the PIN
    for (let i = 0; i < 5; i++) {
      const res = await H.exit.POST(
        new Request(
          url('/api/focus/max/exit'),
          ownerInit(
            json({
              action: 'confirm',
              reflection: 'a reflection that is long enough here',
              pin: '000000',
              vault,
            }),
          ),
        ),
      )
      expect(res.status).toBe(401)
      expect(((await res.json()) as { code?: string }).code).toBe('pin_incorrect')
    }
    const locked = await H.exit.POST(
      new Request(
        url('/api/focus/max/exit'),
        ownerInit(
          json({
            action: 'confirm',
            reflection: 'a reflection that is long enough here',
            pin: '000000',
            vault,
          }),
        ),
      ),
    )
    expect(locked.status).toBe(429)
    expect(locked.headers.get('retry-after')).not.toBeNull()
    const limited = (await locked.json()) as { code?: string; retryAfterSec?: number }
    expect(limited.code).toBe('pin_rate_limited')
    expect(limited.retryAfterSec).toBeGreaterThan(0)
  })

  it('keeps the attempt count on the session row, so a restart cannot reset it (LOK-905)', async () => {
    const status = await H.max.GET(new Request(url('/api/focus/max'), ownerInit()))
    const body = (await status.json()) as { lock: { sessionId: number | null } }
    const sessionId = body.lock.sessionId!
    expect(sessionId).not.toBeNull()

    const row = H.db
      .getDb()
      .select()
      .from(H.db.focusSessions)
      .where(eq(H.db.focusSessions.id, sessionId))
      .get()!
    expect(row.exitPinFailures).toBe(5)
    expect(row.exitPinWindowStart).not.toBeNull()

    // Reaching the limit leaves one friction row for the guessing.
    const limitRows = H.db
      .getDb()
      .select()
      .from(H.db.frictionEvents)
      .where(eq(H.db.frictionEvents.sessionId, sessionId))
      .all()
      .filter((r) => (r.reflection ?? '').includes('PIN attempt limit'))
    expect(limitRows).toHaveLength(1)

    // A fresh module instance stands in for a restarted server: the old
    // in-memory map would be gone, the row is not.
    vi.resetModules()
    const restarted = await import('@/server/handlers/focus/max/exit/route')
    const after = await restarted.POST(
      new Request(
        url('/api/focus/max/exit'),
        ownerInit(
          json({
            action: 'confirm',
            reflection: 'a reflection that is long enough here',
            pin: '135790',
            vault,
          }),
        ),
      ),
    )
    expect(after.status).toBe(429)
  })

  it('a few (not lockout-level) failures do not block the correct PIN', async () => {
    // The counter is keyed to the session row, so starting a new session is a
    // fresh window. Ending the locked-out session first frees its row.
    const status = await H.max.GET(new Request(url('/api/focus/max'), ownerInit()))
    const body = (await status.json()) as { lock: { sessionId: number | null } }
    const db = H.db.getDb()
    db.delete(H.db.frictionEvents).run()
    if (body.lock.sessionId !== null) {
      db.delete(H.db.focusSessions).where(eq(H.db.focusSessions.id, body.lock.sessionId)).run()
    }

    // fresh session + fresh exit request, backdated past the cooldown
    const start = await H.max.POST(
      new Request(url('/api/focus/max'), ownerInit(json({ minutes: 20 }))),
    )
    expect(start.status).toBe(201)
    await H.exit.POST(
      new Request(url('/api/focus/max/exit'), ownerInit(json({ action: 'request' }))),
    )
    backdateExitRequest(2)

    const wrong = await H.exit.POST(
      new Request(
        url('/api/focus/max/exit'),
        ownerInit(
          json({
            action: 'confirm',
            reflection: 'a reflection that is long enough here',
            pin: '999999',
            vault,
          }),
        ),
      ),
    )
    expect(wrong.status).toBe(401)

    const right = await H.exit.POST(
      new Request(
        url('/api/focus/max/exit'),
        ownerInit(
          json({
            action: 'confirm',
            reflection: 'a reflection that is long enough here',
            pin: '135790',
            vault,
          }),
        ),
      ),
    )
    expect(right.status).toBe(200)
    const done = (await right.json()) as {
      session: { id: number; state: string | null; exitReason: string | null; endedEarly: boolean }
    }
    expect(done.session.state).toBe('ended')
    expect(done.session.exitReason).toBe('pin')
    expect(done.session.endedEarly).toBe(true)

    // A correct PIN clears only its own session's counter.
    const cleared = H.db
      .getDb()
      .select()
      .from(H.db.focusSessions)
      .where(eq(H.db.focusSessions.id, done.session.id))
      .get()!
    expect(cleared.exitPinFailures).toBe(0)
    expect(cleared.exitPinWindowStart).toBeNull()
  })
})

describe('/api/focus/max/history', () => {
  it('lists max sessions and the exit reflections (friction log)', async () => {
    const res = await H.history.GET(new Request(url('/api/focus/max/history'), ownerInit()))
    expect(res.status).toBe(200)
    const body = (await res.json()) as {
      ok: boolean
      sessions: { mode: string; exitReason: string | null; state: string | null }[]
      exits: { trigger: string; proceeded: boolean }[]
    }
    expect(body.ok).toBe(true)
    expect(body.sessions.length).toBeGreaterThan(0)
    expect(body.sessions.every((s) => s.mode === 'max')).toBe(true)
    expect(body.exits.length).toBe(1)
    expect(body.exits[0]).toMatchObject({ trigger: 'max_focus_exit', proceeded: true })
  })

  it('rejects a bad limit query at the boundary (rule 5)', async () => {
    const bad = await H.history.GET(
      new Request(url('/api/focus/max/history?limit=nope'), ownerInit()),
    )
    expect(bad.status).toBe(400)
  })
})

describe('route coverage (M2-29) — the max focus slice in the hub registry', () => {
  it('every focus/max route shim method is registered for the native hub', async () => {
    const { readdirSync, readFileSync, statSync } = await import('node:fs')
    const { join, relative, resolve, sep } = await import('node:path')
    const { registeredRoutes } = await import('@/hub/handlers-registry')

    const maxDir = resolve(__dirname, '../app/api/focus/max')
    const walk = (dir: string): string[] => {
      const out: string[] = []
      for (const entry of readdirSync(dir)) {
        const full = join(dir, entry)
        if (statSync(full).isDirectory()) out.push(...walk(full))
        else if (entry === 'route.ts') out.push(full)
      }
      return out
    }
    const methodsOf = (file: string): string[] =>
      ['GET', 'POST', 'PUT', 'PATCH', 'DELETE'].filter((m) =>
        new RegExp(
          `export\s+(?:const|async\s+function|function)\s+${m}\b|export\s*\{[^}]*\b${m}\b`,
        ).test(readFileSync(file, 'utf8')),
      )

    const registered = new Set(registeredRoutes().map((r) => `${r.method} ${r.path}`))
    const missing: string[] = []
    for (const file of walk(maxDir)) {
      const rel = relative(resolve(maxDir), file).split(sep).slice(0, -1).join('/')
      const path = `/api/focus/max/${rel}`.replace(/\/$/, '')
      for (const method of methodsOf(file)) {
        if (!registered.has(`${method} ${path}`)) missing.push(`${method} ${path}`)
      }
    }
    // start/status, exit, extend, history — every shim the epic adds
    expect(missing).toEqual([])
    expect(registered.has('GET /api/focus/max')).toBe(true)
    expect(registered.has('POST /api/focus/max')).toBe(true)
    expect(registered.has('POST /api/focus/max/exit')).toBe(true)
    expect(registered.has('POST /api/focus/max/extend')).toBe(true)
    expect(registered.has('GET /api/focus/max/history')).toBe(true)
  })
})
