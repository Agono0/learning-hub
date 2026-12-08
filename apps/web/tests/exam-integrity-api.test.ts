/**
 * The integrity route of one sitting (spec 24/18 ARE-196 to ARE-202, 24/72 ARE-540).
 *
 * What these hold against the real handlers and a real database: a decline writes
 * the decline and nothing else, a signal with no consent is refused with its
 * reason, the allowed kinds are recorded and the refused kinds never reach the
 * table, a closed sitting takes no more events, and a key pinned to another
 * workspace cannot read or write this one's sitting.
 */
import { mkdtempSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { beforeAll, describe, expect, it } from 'vitest'
import { makeTestOwner, sessionOwner, type TestOwner } from './helpers/principal'

process.env.LEARNING_HUB_DB = join(mkdtempSync(join(tmpdir(), 'lh-exam-integrity-')), 'r.db')

const NOW = Date.now()
const iso = (ms: number) => new Date(ms).toISOString()

const paper = {
  seed: 1,
  order: ['s'],
  report: {},
  sections: [
    {
      id: 's',
      questions: [
        {
          cardId: 1,
          sectionId: 's',
          type: 'mcq',
          prompt: 'Q1',
          options: ['a', 'b'],
          answerIndex: 1,
        },
      ],
    },
  ],
}

const config = (mode: 'allow' | 'warn' | 'end') => ({
  timing: { totalMinutes: 30, allowPause: false, randomSectionOrder: false },
  scoring: {
    pointsPerQuestion: 1,
    negativeFraction: 0,
    partialCredit: 'none',
    sectionWeights: null,
    passFraction: 0.5,
    bands: [],
  },
  sections: [
    {
      id: 's',
      nameEn: 'One',
      nameAr: 'واحد',
      count: 1,
      minutes: null,
      mix: [{ type: 'mcq', weight: 1 }],
      lockOnLeave: false,
    },
  ],
  integrity: { mode },
})

let owner: TestOwner
/** The owner at the keyboard in HOME: the caller the write route admits. */
let learner: TestOwner
let homeKey: string
let otherKey: string
/** A key minted with the sitting scope: it still may not write, because the route is a session's. */
let writeKey: string
let runningWarn = 0
let runningAllow = 0
let closed = 0

const ctx = (id: number) => ({ params: Promise.resolve({ id: String(id) }) })
const get = (key: string, id: number) =>
  new Request(`http://localhost:3000/api/exam-attempts/${id}/integrity`, {
    headers: owner.bearer(key),
  })
/** A write as the owner at the keyboard: the integrity route is a session's, never a key's. */
const postAsSession = (id: number, body: unknown) =>
  learner.request(`/api/exam-attempts/${id}/integrity`, { method: 'POST', json: body })

/** A write carrying a key, which the route refuses whatever the key holds. */
const postAsKey = (key: string, id: number, body: unknown) =>
  new Request(`http://localhost:3000/api/exam-attempts/${id}/integrity`, {
    method: 'POST',
    headers: { ...owner.bearer(key), 'content-type': 'application/json' },
    body: JSON.stringify(body),
  })

let R: typeof import('../src/server/handlers/exam-attempts/[id]/integrity/route')

beforeAll(async () => {
  const db = await import('@learning-hub/db')
  owner = await makeTestOwner()
  const client = db.getDb()
  const tenant = (name: string) =>
    db.createWorkspace({
      name,
      creatorId: owner.actorId,
      creatorEmail: 'owner@example.test',
      creatorLanguage: 'en',
    }).workspaceId
  const HOME = tenant('Home')
  const OTHER = tenant('Other')
  homeKey = db.apiKeysRepo.createApiKey({
    workspaceId: HOME,
    principalId: owner.actorId,
    label: 'home',
    scopes: ['exam:read'],
  }).value
  otherKey = db.apiKeysRepo.createApiKey({
    workspaceId: OTHER,
    principalId: owner.actorId,
    label: 'other',
    scopes: ['exam:read'],
  }).value

  writeKey = db.apiKeysRepo.createApiKey({
    workspaceId: HOME,
    principalId: owner.actorId,
    label: 'home-write',
    scopes: ['exam:write'],
  }).value

  // The owner's session, pinned to HOME, for the writes a key may not make.
  const { createVerifiedSession } = await import('@learning-hub/db/repos/owner-auth')
  learner = sessionOwner(
    owner.actorId,
    createVerifiedSession({
      actorId: owner.actorId,
      kind: 'browser',
      deviceLabel: 'integrity suite',
      workspaceId: HOME,
    }).token,
  )

  const profile = (mode: 'allow' | 'warn' | 'end', name: string) =>
    db.examProfilesRepo.createExamProfile(
      {
        nameEn: name,
        nameAr: name,
        regionTag: 'any',
        language: 'en',
        sourceNote: '',
        config: config(mode) as never,
      },
      { workspaceId: HOME },
    )

  const warn = profile('warn', 'Warned')
  const allow = profile('allow', 'Quiet')
  const add = (
    profileId: number,
    status: 'running' | 'submitted',
    mode: 'allow' | 'warn' | 'end',
  ) =>
    client
      .insert(db.examAttempts)
      .values({
        workspaceId: HOME,
        profileId,
        profileVersion: 1,
        configSnapshot: config(mode) as never,
        paper: paper as never,
        answers: [],
        status,
        startedAt: iso(NOW - 60_000),
        endsAt: iso(NOW + 3_600_000),
        submittedAt: status === 'running' ? null : iso(NOW - 1_000),
      })
      .returning()
      .get().id
  runningWarn = add(warn.id, 'running', 'warn')
  runningAllow = add(allow.id, 'running', 'allow')
  closed = add(warn.id, 'submitted', 'warn')

  R = await import('../src/server/handlers/exam-attempts/[id]/integrity/route')
})

describe('the disclosure a sitting shows', () => {
  it('states what is collected, what never is, and that no answer has been given yet', async () => {
    const res = await R.GET(get(homeKey, runningWarn), ctx(runningWarn))
    expect(res.status).toBe(200)
    const body = (await res.json()) as {
      mode: string
      asksConsent: boolean
      collected: string[]
      neverCollected: string[]
      consent: string | null
      disclosureVersion: string
    }
    expect(body.mode).toBe('warn')
    expect(body.asksConsent).toBe(true)
    expect(body.consent).toBeNull()
    expect(body.collected).toEqual(['exam.integrity.collected.focus'])
    expect(body.neverCollected).toHaveLength(6)
    expect(body.neverCollected).toContain('exam.integrity.never.camera')
    expect(body.disclosureVersion).toMatch(/^\d{4}-\d{2}-\d{2}\.\d+$/)
  })

  it('asks nothing at all for an exam that collects nothing', async () => {
    const res = await R.GET(get(homeKey, runningAllow), ctx(runningAllow))
    const body = (await res.json()) as { mode: string; asksConsent: boolean }
    expect(body.mode).toBe('allow')
    expect(body.asksConsent).toBe(false)
  })
})

describe('a sitting without consent (ARE-540, ARE-541)', () => {
  it('records the decline, refuses the signal, and says why', async () => {
    const declined = await R.POST(
      postAsSession(runningWarn, { consent: { granted: false } }),
      ctx(runningWarn),
    )
    expect(declined.status).toBe(200)
    expect(await declined.json()).toMatchObject({ consent: 'declined', recorded: 0 })

    const signal = await R.POST(
      postAsSession(runningWarn, { events: [{ kind: 'leave', durationMs: 30_000 }] }),
      ctx(runningWarn),
    )
    const body = (await signal.json()) as {
      recorded: number
      refused: Array<{ kind: string; reason: string }>
      reason: string | null
      summary: { leaves: number; consent: string }
    }
    expect(body.recorded).toBe(0)
    expect(body.refused).toEqual([{ kind: 'leave', reason: 'no_consent' }])
    expect(body.reason).toBe('consent_declined')
    expect(body.summary.leaves).toBe(0)
    expect(body.summary.consent).toBe('declined')

    const db = await import('@learning-hub/db')
    const rows = db.getDb().select().from(db.examIntegrityEvents).all()
    expect(rows).toHaveLength(1)
    expect(rows[0]!.kind).toBe('consent')
    expect(rows[0]!.granted).toBe(false)
  })
})

describe('a consented sitting (ARE-196, ARE-347)', () => {
  it('records a leave with its duration and keeps the short ones out', async () => {
    const granted = await R.POST(
      postAsSession(runningWarn, { consent: { granted: true } }),
      ctx(runningWarn),
    )
    expect(await granted.json()).toMatchObject({ consent: 'granted' })

    const long = await R.POST(
      postAsSession(runningWarn, { events: [{ kind: 'leave', durationMs: 8_000 }] }),
      ctx(runningWarn),
    )
    expect(await long.json()).toMatchObject({ recorded: 1, refused: [] })

    const short = await R.POST(
      postAsSession(runningWarn, { events: [{ kind: 'leave', durationMs: 1_200 }] }),
      ctx(runningWarn),
    )
    expect(await short.json()).toMatchObject({
      recorded: 0,
      refused: [{ kind: 'leave', reason: 'too_short' }],
    })
  })

  it('refuses every kind the spec says is never collected', async () => {
    const res = await R.POST(
      postAsSession(runningWarn, {
        events: [
          { kind: 'screenshot' },
          { kind: 'keystroke' },
          { kind: 'camera_frame' },
          { kind: 'clipboard' },
          { kind: 'other_app' },
        ],
      }),
      ctx(runningWarn),
    )
    const body = (await res.json()) as {
      recorded: number
      refused: Array<{ kind: string; reason: string }>
    }
    expect(body.recorded).toBe(0)
    expect(body.refused.map((entry) => entry.reason)).toEqual([
      'refused_kind',
      'refused_kind',
      'refused_kind',
      'refused_kind',
      'refused_kind',
    ])

    const db = await import('@learning-hub/db')
    const kinds = db
      .getDb()
      .select()
      .from(db.examIntegrityEvents)
      .all()
      .map((row) => row.kind)
    expect(kinds).not.toContain('screenshot')
    expect(kinds).not.toContain('keystroke')
    expect(kinds.sort()).toEqual(['consent', 'consent', 'leave'])
  })

  it('shows counts with no content to a reader', async () => {
    const res = await R.GET(get(homeKey, runningWarn), ctx(runningWarn))
    const body = (await res.json()) as {
      consent: string
      summary: { leaves: number; totalAwayMs: number; longestAwayMs: number; events: unknown[] }
    }
    expect(body.consent).toBe('granted')
    expect(body.summary.leaves).toBe(1)
    expect(body.summary.totalAwayMs).toBe(8_000)
    expect(body.summary.longestAwayMs).toBe(8_000)
    expect(body.summary.events).toHaveLength(1)
    expect(Object.keys(body.summary.events[0] as object).sort()).toEqual(['at', 'durationMs'])
  })

  it('records the honesty statement as its own kind (ARE-202)', async () => {
    const res = await R.POST(
      postAsSession(runningWarn, { statement: { acknowledged: true } }),
      ctx(runningWarn),
    )
    expect(await res.json()).toMatchObject({ recorded: 1 })
    const again = await R.GET(get(homeKey, runningWarn), ctx(runningWarn))
    const body = (await again.json()) as { summary: { statementAcknowledged: boolean } }
    expect(body.summary.statementAcknowledged).toBe(true)
  })

  it('records nothing at all on an exam that collects nothing, even with consent', async () => {
    const res = await R.POST(
      postAsSession(runningAllow, {
        consent: { granted: true },
        events: [{ kind: 'leave', durationMs: 60_000 }],
      }),
      ctx(runningAllow),
    )
    const body = (await res.json()) as {
      recorded: number
      refused: Array<{ kind: string; reason: string }>
    }
    expect(body.recorded).toBe(0)
    expect(body.refused).toEqual([{ kind: 'leave', reason: 'mode_off' }])
  })
})

describe('the boundaries of the route', () => {
  it('refuses a write to a closed sitting', async () => {
    const res = await R.POST(
      postAsSession(closed, { events: [{ kind: 'leave', durationMs: 9_000 }] }),
      ctx(closed),
    )
    expect(res.status).toBe(409)
  })

  it('reads a closed sitting without writing to it', async () => {
    const res = await R.GET(get(homeKey, closed), ctx(closed))
    expect(res.status).toBe(200)
  })

  it('is not reachable from another workspace, and a key may not write it at all', async () => {
    expect((await R.GET(get(otherKey, runningWarn), ctx(runningWarn))).status).toBe(404)
    const events = { events: [{ kind: 'leave', durationMs: 9_000 }] }
    // A key that holds the sitting scope is still refused: this route is a session's.
    const write = await R.POST(postAsKey(writeKey, runningWarn, events), ctx(runningWarn))
    expect(write.status).toBe(403)
    expect(await write.json()).toMatchObject({ detail: { code: 'session_required' } })
    // A key from another workspace is refused one step earlier, for the capability it lacks.
    const stranger = await R.POST(postAsKey(otherKey, runningWarn, events), ctx(runningWarn))
    expect(stranger.status).toBe(403)
    expect(await stranger.json()).toMatchObject({ code: 'capability_missing' })
  })

  it('refuses an id that is not one', async () => {
    const res = await R.GET(
      new Request('http://localhost:3000/api/exam-attempts/x/integrity', {
        headers: owner.bearer(homeKey),
      }),
      ctx(0),
    )
    expect(res.status).toBe(400)
  })
})
