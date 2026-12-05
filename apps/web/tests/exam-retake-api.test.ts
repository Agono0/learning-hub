/** Retake rules at the start route and the profile save route (ARE-033). */
import { beforeAll, describe, expect, it, vi } from 'vitest'
import { mkdtempSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join } from 'node:path'

process.env.LEARNING_HUB_DB = join(mkdtempSync(join(tmpdir(), 'lh-exam-retake-')), 'r.db')

vi.mock('@/lib/auth', async (orig) => (await import('./helpers/owner-auth')).ownerAuth(orig))

type Retake = import('@learning-hub/core/exam-profiles').ExamRetakePolicy
let A: typeof import('../src/server/handlers/exam-profiles/[id]/attempts/route')
let P: typeof import('../src/server/handlers/exam-profiles/route')
let db: typeof import('@learning-hub/db')
let baseConfig: import('@learning-hub/core/exam-profiles').ExamProfileConfig

const ctx = (id: number) => ({ params: Promise.resolve({ id: String(id) }) })
const json = (url: string, body: unknown) =>
  new Request(url, {
    method: 'POST',
    headers: { 'content-type': 'application/json' },
    body: JSON.stringify(body),
  })
const H = 3_600_000

beforeAll(async () => {
  db = await import('@learning-hub/db')
  const { EXAM_PROFILE_PRESETS } = await import('@learning-hub/core/exam-profiles')
  baseConfig = EXAM_PROFILE_PRESETS[0]!.config
  A = await import('../src/server/handlers/exam-profiles/[id]/attempts/route')
  P = await import('../src/server/handlers/exam-profiles/route')
})

function profileWith(retake: Retake | undefined, name: string) {
  return db.examProfilesRepo.createExamProfile(
    {
      nameEn: name,
      nameAr: name,
      regionTag: 'any',
      language: 'en',
      sourceNote: '',
      config: { ...baseConfig, ...(retake ? { retake } : {}) },
    },
    { workspaceId: 'local' },
  )
}

function sit(profileId: number, startedAgoH: number, endedAgoH: number | null) {
  const started = new Date(Date.now() - startedAgoH * H).toISOString()
  db.getDb()
    .insert(db.examAttempts)
    .values({
      profileId,
      profileVersion: 1,
      configSnapshot: baseConfig,
      paper: { seed: 1, order: [], report: {}, sections: [] } as never,
      status: endedAgoH === null ? 'running' : 'submitted',
      startedAt: started,
      endsAt: new Date(Date.parse(started) + H).toISOString(),
      submittedAt: endedAgoH === null ? null : new Date(Date.now() - endedAgoH * H).toISOString(),
    })
    .run()
}

const start = (id: number) =>
  A.POST(json(`http://x/api/exam-profiles/${id}/attempts`, { deckIds: [1] }), ctx(id))

describe('start route', () => {
  it('answers 429 with the minutes left and a code the screen can switch on', async () => {
    const p = profileWith({ kind: 'cooldown', hours: 6 }, 'cool')
    sit(p.id, 3, 2)
    const res = await start(p.id)
    expect(res.status).toBe(429)
    const body = (await res.json()) as {
      code: string
      detail: { retryAfterMinutes: number; reason: string }
    }
    expect(body.code).toBe('exam_retake_wait')
    expect(body.detail.reason).toBe('cooldown')
    expect(body.detail.retryAfterMinutes).toBeGreaterThan(238)
    expect(body.detail.retryAfterMinutes).toBeLessThanOrEqual(240)
  })

  it('answers 429 once the daily limit is used, counting an open sitting', async () => {
    const p = profileWith({ kind: 'max_per_day', perDay: 2 }, 'daily')
    sit(p.id, 2, 1)
    sit(p.id, 1, null)
    const res = await start(p.id)
    expect(res.status).toBe(429)
    expect(((await res.json()) as { detail: { reason: string } }).detail.reason).toBe('max_per_day')
  })

  it('does not refuse once the wait has passed', async () => {
    const p = profileWith({ kind: 'cooldown', hours: 6 }, 'passed')
    sit(p.id, 12, 8)
    expect((await start(p.id)).status).not.toBe(429)
  })

  it('does not refuse a profile with no rule, however many sittings it has', async () => {
    const p = profileWith(undefined, 'free')
    sit(p.id, 3, 2)
    sit(p.id, 2, 1)
    expect((await start(p.id)).status).not.toBe(429)
  })

  it("does not count another profile's sittings", async () => {
    const a = profileWith({ kind: 'cooldown', hours: 6 }, 'a')
    const b = profileWith({ kind: 'cooldown', hours: 6 }, 'b')
    sit(a.id, 3, 2)
    expect((await start(b.id)).status).not.toBe(429)
  })
})

describe('save route', () => {
  const draft = (retake: unknown) => ({
    draft: {
      nameEn: 'x',
      nameAr: 'س',
      regionTag: 'any',
      language: 'en',
      sourceNote: '',
      config: { ...baseConfig, retake },
    },
  })

  it('stores a valid rule on the profile', async () => {
    const res = await P.POST(
      json('http://x/api/exam-profiles', draft({ kind: 'cooldown', hours: 12 })),
    )
    expect(res.status).toBe(201)
    const { profile } = (await res.json()) as { profile: { config: { retake: Retake } } }
    expect(profile.config.retake).toEqual({ kind: 'cooldown', hours: 12 })
  })

  it('refuses an out-of-range rule and an unknown kind', async () => {
    expect(
      (await P.POST(json('http://x/api/exam-profiles', draft({ kind: 'cooldown', hours: 0 }))))
        .status,
    ).toBe(400)
    expect(
      (await P.POST(json('http://x/api/exam-profiles', draft({ kind: 'weekly' })))).status,
    ).toBe(400)
  })
})
