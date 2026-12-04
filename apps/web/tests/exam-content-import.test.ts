/**
 * Exam content moving in and out (spec 24/16, 24/22, 24/25): a profile exports with its questions
 * and imports back as the same paper, a preview writes nothing, a stale preview is refused, a
 * template starts a profile with no questions, and the data export never carries an open sitting.
 */
import { mkdtempSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { beforeAll, describe, expect, it } from 'vitest'
import { ownerInit } from './helpers/principal'

process.env.LEARNING_HUB_DB = join(mkdtempSync(join(tmpdir(), 'lh-exam-content-')), 'db.sqlite')

let EXPORT: typeof import('@/server/handlers/exam-profiles/[id]/export/route')
let IMPORT: typeof import('@/server/handlers/exam-profiles/import/route')
let TEMPLATES: typeof import('@/server/handlers/exam-profiles/templates/route')
let DRILL: typeof import('@/server/handlers/exam-attempts/drill/route')
let START: typeof import('@/server/handlers/exam-profiles/templates/[id]/start/route')
let db: typeof import('@learning-hub/db')
let core: typeof import('@learning-hub/core/exam-profiles')

const DRAFT = {
  nameEn: 'Content paper',
  nameAr: 'ورقة المحتوى',
  regionTag: 'any',
  language: 'en' as const,
  sourceNote: 'written for this test',
  config: {
    timing: { totalMinutes: 30, allowPause: false, randomSectionOrder: false },
    scoring: {
      pointsPerQuestion: 1,
      negativeFraction: 0,
      partialCredit: 'none' as const,
      sectionWeights: null,
      passFraction: null,
      bands: [],
    },
    sections: [
      {
        id: 'mcq',
        nameEn: 'Multiple choice',
        nameAr: 'اختيار من متعدد',
        count: 2,
        minutes: null,
        mix: [{ type: 'mcq', weight: 1 }],
        lockOnLeave: false,
      },
    ],
  },
}

const choice = (stableId: string, prompt: string) => ({
  stableId,
  type: 'choice' as const,
  level: 'understand' as const,
  prompt,
  promptDirection: 'auto' as const,
  payload: {
    kind: 'choice' as const,
    options: [
      { id: 'a', text: 'one', correct: true },
      { id: 'b', text: 'two', correct: false },
    ],
  },
  explanation: 'because',
  passageStableId: null,
})

let profileId = 0
const ctx = (id: string | number) => ({ params: Promise.resolve({ id: String(id) }) })
const post = (url: string, body: string) =>
  new Request(
    `http://localhost${url}`,
    ownerInit({ method: 'POST', headers: { 'content-type': 'application/json' }, body }),
  )
const get = (url: string) => new Request(`http://localhost${url}`, ownerInit())
const profileCount = () => db.examProfilesRepo.listExamProfiles({ workspaceId: 'local' }).length

beforeAll(async () => {
  db = await import('@learning-hub/db')
  core = await import('@learning-hub/core/exam-profiles')
  profileId = db.examProfilesRepo.createExamProfile(DRAFT, { workspaceId: 'local' }).id
  db.createExamQuestion(profileId, choice('q1', 'First question?'))
  db.createExamQuestion(profileId, choice('q2', 'Second question?'))
  EXPORT = await import('@/server/handlers/exam-profiles/[id]/export/route')
  IMPORT = await import('@/server/handlers/exam-profiles/import/route')
  TEMPLATES = await import('@/server/handlers/exam-profiles/templates/route')
  DRILL = await import('@/server/handlers/exam-attempts/drill/route')
  START = await import('@/server/handlers/exam-profiles/templates/[id]/start/route')
})

describe('export and import round trip', () => {
  it('carries the questions, and imports back with the same config and corpus hash', async () => {
    const res = await EXPORT.GET(get(`/api/exam-profiles/${profileId}/export`), ctx(profileId))
    const text = await res.text()
    const doc = JSON.parse(text)
    expect(doc.questions).toHaveLength(2)
    expect(JSON.stringify(doc)).not.toMatch(/"id"\s*:\s*\d|createdAt|profileId/)

    const before = profileCount()
    const previewRes = await IMPORT.POST(post('/api/exam-profiles/import?preview=1', text))
    const preview = await previewRes.json()
    expect(previewRes.status).toBe(200)
    expect(preview.questions).toBe(2)
    expect(profileCount()).toBe(before)

    const imported = await IMPORT.POST(post('/api/exam-profiles/import', text))
    expect(imported.status).toBe(201)
    const body = await imported.json()
    expect(profileCount()).toBe(before + 1)
    expect(body.configHash).toBe(preview.configHash)
    expect(body.corpusHash).toBe(preview.corpusHash)
    const copied = db.listExamQuestions(body.profile.id)
    expect(copied.map((q) => q.stableId).sort()).toEqual(['q1', 'q2'])
    expect(
      core.examCorpusHash(
        copied.map((q) => core.toPortableQuestion(q)),
        [],
      ),
    ).toBe(body.corpusHash)
  })

  it('a document with a bad question writes no profile at all', async () => {
    const doc = JSON.parse(
      await (
        await EXPORT.GET(get(`/api/exam-profiles/${profileId}/export`), ctx(profileId))
      ).text(),
    )
    doc.questions[1].prompt = ''
    const before = profileCount()
    const res = await IMPORT.POST(post('/api/exam-profiles/import', JSON.stringify(doc)))
    expect(res.status).toBe(400)
    expect(profileCount()).toBe(before)
  })

  it('?questions=0 exports the structure only', async () => {
    const doc = JSON.parse(
      await (
        await EXPORT.GET(get(`/api/exam-profiles/${profileId}/export?questions=0`), ctx(profileId))
      ).text(),
    )
    expect(doc.questions).toBeUndefined()
  })
})

describe('deck text import', () => {
  const deck = JSON.stringify({
    kind: 'learning-hub-deck',
    version: 1,
    name: 'Bio',
    cards: [
      {
        type: 'basic',
        content: { basic: { front: 'Powerhouse?', back: 'Mitochondria' } },
        tags: [],
      },
      {
        type: 'basic',
        content: { basic: { front: 'Powerhouse?', back: 'Mitochondria' } },
        tags: [],
      },
    ],
  })
  const url = (extra: string) =>
    `/api/exam-profiles/import?format=hub-deck&profileId=${profileId}${extra}`

  it('a preview writes nothing and reports each row', async () => {
    const before = db.listExamQuestions(profileId).length
    const res = await IMPORT.POST(post(url('&preview=1'), deck))
    const body = await res.json()
    expect(res.status).toBe(200)
    expect(body.counts).toMatchObject({ new: 1, duplicate: 1 })
    expect(body.rows.every((r: Record<string, unknown>) => !('draft' in r))).toBe(true)
    expect(db.listExamQuestions(profileId).length).toBe(before)
  })

  it('confirm needs the fingerprint, refuses a changed file, then writes once', async () => {
    const preview = await (await IMPORT.POST(post(url('&preview=1'), deck))).json()
    expect((await IMPORT.POST(post(url(''), deck))).status).toBe(400)
    const changed = deck.replace('Mitochondria', 'Nucleus')
    expect(
      (await IMPORT.POST(post(url(`&fingerprint=${preview.fingerprint}`), changed))).status,
    ).toBe(409)
    const ok = await IMPORT.POST(post(url(`&fingerprint=${preview.fingerprint}`), deck))
    expect(ok.status).toBe(201)
    expect((await ok.json()).imported).toBe(1)
    // The same file again finds its question already there.
    const again = await (await IMPORT.POST(post(url('&preview=1'), deck))).json()
    expect(again.counts.new).toBe(0)
  })

  it('another workspace profile is not found', async () => {
    const res = await IMPORT.POST(
      post('/api/exam-profiles/import?format=hub-deck&profileId=99999&preview=1', deck),
    )
    expect(res.status).toBe(404)
  })
})

describe('templates', () => {
  it('saves a profile as a template and starts a questionless profile from it', async () => {
    const saved = await TEMPLATES.POST(
      post('/api/exam-profiles/templates', JSON.stringify({ profileId, nameEn: 'My template' })),
    )
    expect(saved.status).toBe(201)
    const { template } = await saved.json()
    const dupe = await TEMPLATES.POST(
      post('/api/exam-profiles/templates', JSON.stringify({ profileId, nameEn: 'My template' })),
    )
    expect(dupe.status).toBe(409)
    const list = await (await TEMPLATES.GET(get('/api/exam-profiles/templates'))).json()
    expect(list.templates.map((t: { id: number }) => t.id)).toContain(template.id)

    const started = await START.POST(
      post(
        `/api/exam-profiles/templates/${template.id}/start`,
        JSON.stringify({ nameEn: 'From template', nameAr: 'من قالب' }),
      ),
      ctx(template.id),
    )
    expect(started.status).toBe(201)
    const { profile } = await started.json()
    expect(db.listExamQuestions(profile.id)).toHaveLength(0)
    expect(profile.sourceNote.length).toBeGreaterThan(0)
    expect(profile.config.sections).toHaveLength(1)
  })

  it('a template that does not exist is a 404', async () => {
    const res = await START.POST(
      post('/api/exam-profiles/templates/9999/start', JSON.stringify({ nameEn: 'x', nameAr: 'x' })),
      ctx(9999),
    )
    expect(res.status).toBe(404)
  })
})

describe('data export', () => {
  it('has the format tag and no open sitting', async () => {
    const res = await EXPORT.GET(
      get(`/api/exam-profiles/${profileId}/export?scope=data`),
      ctx(profileId),
    )
    const body = await res.json()
    expect(body.format).toBe('lh-exam-data')
    expect(body.profile.questions.length).toBeGreaterThanOrEqual(2)
    expect(Array.isArray(body.sittings)).toBe(true)
    expect(res.headers.get('content-disposition')).toContain('.lh-exam-data.json')
  })
})

describe('GET /api/exam-attempts/drill (the weakest section)', () => {
  const closed = (
    profile: number,
    fractions: Record<string, number>,
    startedAt: string,
    drill = false,
  ) => {
    const config = {
      ...DRAFT.config,
      sections: [
        { ...DRAFT.config.sections[0]!, id: 'a', nameEn: 'Alpha' },
        { ...DRAFT.config.sections[0]!, id: 'b', nameEn: 'Beta' },
        { ...DRAFT.config.sections[0]!, id: 'c', nameEn: 'Gamma' },
      ],
      ...(drill ? { drill: { sectionId: 'a', fromAttemptId: null } } : {}),
    }
    const paper = {
      seed: 1,
      order: ['a', 'b', 'c'],
      sections: [
        { id: 'a', questions: [{ cardId: 1 }] },
        { id: 'b', questions: [{ cardId: 2 }] },
        { id: 'c', questions: [] },
      ],
      report: {},
    }
    return db.db
      .insert(db.examAttempts)
      .values({
        workspaceId: 'local',
        profileId: profile,
        profileVersion: 1,
        configSnapshot: config as never,
        paper: paper as never,
        answers: [],
        status: 'submitted',
        startedAt,
        endsAt: startedAt,
        submittedAt: startedAt,
        score: {
          perSection: Object.entries(fractions).map(([id, fraction]) => ({ id, fraction })),
          points: 0,
          maxPoints: 0,
          fraction: 0.5,
          band: null,
          passed: null,
        } as never,
      })
      .returning()
      .get()
  }

  it('is null with no closed sitting', async () => {
    const res = await DRILL.GET(get('/api/exam-attempts/drill'))
    expect((await res.json()).source).toBeNull()
  })

  it('names the lowest section that asked a question, from the newest paper sitting only', async () => {
    const older = closed(profileId, { a: 0.9, b: 0.1, c: 0 }, '2026-01-01T00:00:00.000Z')
    const newer = closed(profileId, { a: 0.4, b: 0.8, c: 0 }, '2026-02-01T00:00:00.000Z')
    // A drill is newer still and must not become the thing to drill from.
    closed(profileId, { a: 0 }, '2026-03-01T00:00:00.000Z', true)
    const res = await DRILL.GET(get('/api/exam-attempts/drill'))
    const { source } = await res.json()
    expect(source).toMatchObject({ attemptId: newer.id, sectionId: 'a', sectionNameEn: 'Alpha' })
    expect(source.attemptId).not.toBe(older.id)
  })
})
