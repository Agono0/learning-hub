/**
 * Exam profile lifecycle routes (spec 24/01 ARE-018 from-attempt half, ARE-019):
 * the archived list, the guarded delete with its 409 body, restore, and the
 * from-attempt route.
 */
import { beforeAll, describe, expect, it, vi } from 'vitest'
import { mkdtempSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join } from 'node:path'

process.env.LEARNING_HUB_DB = join(mkdtempSync(join(tmpdir(), 'lh-exam-life-')), 'l.db')

vi.mock('@/lib/auth', async (orig) => (await import('./helpers/owner-auth')).ownerAuth(orig))

let L: typeof import('../src/server/handlers/exam-profiles/route')
let R: typeof import('../src/server/handlers/exam-profiles/[id]/restore/route')
let D: typeof import('../src/server/handlers/exam-profiles/[id]/delete/route')
let F: typeof import('../src/server/handlers/exam-profiles/from-attempt/route')
let db: typeof import('@learning-hub/db')
let baseConfig: import('@learning-hub/core/exam-profiles').ExamProfileConfig

const ctx = (id: number) => ({ params: Promise.resolve({ id: String(id) }) })
const post = (url: string, body: unknown) =>
  new Request(url, {
    method: 'POST',
    headers: { 'content-type': 'application/json' },
    body: JSON.stringify(body),
  })

beforeAll(async () => {
  db = await import('@learning-hub/db')
  const { EXAM_PROFILE_PRESETS } = await import('@learning-hub/core/exam-profiles')
  baseConfig = EXAM_PROFILE_PRESETS[0]!.config
  L = await import('../src/server/handlers/exam-profiles/route')
  R = await import('../src/server/handlers/exam-profiles/[id]/restore/route')
  D = await import('../src/server/handlers/exam-profiles/[id]/delete/route')
  F = await import('../src/server/handlers/exam-profiles/from-attempt/route')
})

function profile(name: string) {
  return db.examProfilesRepo.createExamProfile(
    {
      nameEn: name,
      nameAr: name,
      regionTag: 'any',
      language: 'en',
      sourceNote: '',
      config: baseConfig,
    },
    { workspaceId: 'local' },
  )
}

function sitting(profileId: number, profileVersion: number) {
  const at = '2026-01-10T10:00:00.000Z'
  return db
    .getDb()
    .insert(db.examAttempts)
    .values({
      profileId,
      profileVersion,
      configSnapshot: baseConfig,
      paper: { seed: 1, order: [], report: {}, sections: [] } as never,
      status: 'submitted',
      startedAt: at,
      endsAt: '2026-01-10T10:30:00.000Z',
      submittedAt: at,
    })
    .returning()
    .get()
}

describe('exam profiles list', () => {
  it('hides archived papers by default and lists them with ?archived=1', async () => {
    const active = profile('Active one')
    const gone = profile('Gone one')
    db.examProfilesRepo.archiveExamProfile(gone.id, { workspaceId: 'local' })

    const activeRes = await L.GET(new Request('http://x/api/exam-profiles'))
    const activeBody = (await activeRes.json()) as { profiles: { id: number }[] }
    expect(activeBody.profiles.map((p) => p.id)).toContain(active.id)
    expect(activeBody.profiles.map((p) => p.id)).not.toContain(gone.id)

    const archivedRes = await L.GET(new Request('http://x/api/exam-profiles?archived=1'))
    const archivedBody = (await archivedRes.json()) as {
      profiles: { id: number; deletable: boolean; references: { attempts: number } }[]
    }
    const row = archivedBody.profiles.find((p) => p.id === gone.id)
    expect(row).toBeDefined()
    expect(row!.deletable).toBe(true)
    expect(row!.references.attempts).toBe(0)
    expect(archivedBody.profiles.map((p) => p.id)).not.toContain(active.id)
  })

  it('marks a referenced paper as not deletable with its counts', async () => {
    const used = profile('Used one')
    sitting(used.id, used.version)
    const res = await L.GET(new Request('http://x/api/exam-profiles'))
    const body = (await res.json()) as {
      profiles: { id: number; deletable: boolean; references: { attempts: number } }[]
    }
    const row = body.profiles.find((p) => p.id === used.id)
    expect(row!.deletable).toBe(false)
    expect(row!.references.attempts).toBe(1)
  })
})

describe('guarded delete route', () => {
  it('answers 409 with the counts when a sitting points at the paper', async () => {
    const used = profile('Blocked paper')
    sitting(used.id, used.version)
    const res = await D.POST(
      new Request(`http://x/api/exam-profiles/${used.id}/delete`, { method: 'POST' }),
      ctx(used.id),
    )
    expect(res.status).toBe(409)
    const body = (await res.json()) as {
      error: string
      references: { attempts: number }
      blockers: { key: string; count: number }[]
    }
    expect(body.error).toBe('Exam profile is in use')
    expect(body.references.attempts).toBe(1)
    expect(body.blockers).toEqual([{ key: 'attempts', count: 1 }])
    expect(db.examProfilesRepo.getExamProfile(used.id, { workspaceId: 'local' })).not.toBeNull()
  })

  it('deletes an unused paper, then 404s on a second try', async () => {
    const loose = profile('Loose paper')
    const first = await D.POST(
      new Request(`http://x/api/exam-profiles/${loose.id}/delete`, { method: 'POST' }),
      ctx(loose.id),
    )
    expect(first.status).toBe(200)
    expect(await first.json()).toEqual({ deleted: true })
    const second = await D.POST(
      new Request(`http://x/api/exam-profiles/${loose.id}/delete`, { method: 'POST' }),
      ctx(loose.id),
    )
    expect(second.status).toBe(404)
  })
})

describe('restore route', () => {
  it('brings an archived paper back to the active list', async () => {
    const p = profile('Come back')
    db.examProfilesRepo.archiveExamProfile(p.id, { workspaceId: 'local' })
    const res = await R.POST(
      new Request(`http://x/api/exam-profiles/${p.id}/restore`, { method: 'POST' }),
      ctx(p.id),
    )
    expect(res.status).toBe(200)
    const body = (await res.json()) as { profile: { id: number; archivedAt: string | null } }
    expect(body.profile.id).toBe(p.id)
    expect(body.profile.archivedAt).toBeNull()
  })

  it('404s for a paper that does not exist', async () => {
    const res = await R.POST(
      new Request('http://x/api/exam-profiles/999999/restore', { method: 'POST' }),
      ctx(999999),
    )
    expect(res.status).toBe(404)
  })
})

describe('from-attempt route', () => {
  it('creates a user paper from the sitting and names it with the sitting id', async () => {
    const source = profile('Source paper')
    const s = sitting(source.id, source.version)
    const res = await F.POST(post('http://x/api/exam-profiles/from-attempt', { attemptId: s.id }))
    expect(res.status).toBe(201)
    const body = (await res.json()) as {
      profile: { nameEn: string; origin: string; presetId: string | null; id: number }
    }
    expect(body.profile.id).not.toBe(source.id)
    expect(body.profile.nameEn).toBe(`From attempt ${s.id}: Source paper`)
    expect(body.profile.origin).toBe('user')
    expect(body.profile.presetId).toBeNull()
  })

  it('rejects a body that is not a positive sitting id', async () => {
    const res = await F.POST(post('http://x/api/exam-profiles/from-attempt', { attemptId: -3 }))
    expect(res.status).toBe(400)
  })

  it('404s when the sitting does not exist', async () => {
    const res = await F.POST(post('http://x/api/exam-profiles/from-attempt', { attemptId: 999999 }))
    expect(res.status).toBe(404)
    expect(await res.json()).toEqual({ error: 'Sitting not found' })
  })
})
