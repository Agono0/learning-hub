/**
 * Portable exam profiles over the wire (spec 24/01 ARE-009): the export route
 * downloads one document, the import route reads it back, and a refused
 * document writes nothing.
 */
import { mkdtempSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { beforeAll, describe, expect, it } from 'vitest'
import { ownerInit } from './helpers/principal'

process.env.LEARNING_HUB_DB = join(mkdtempSync(join(tmpdir(), 'lh-exam-portable-')), 'db.sqlite')

let EXPORT: typeof import('@/server/handlers/exam-profiles/[id]/export/route')
let IMPORT: typeof import('@/server/handlers/exam-profiles/import/route')
let repo: typeof import('@learning-hub/db').examProfilesRepo

const DRAFT = {
  nameEn: 'Portable paper',
  nameAr: 'ورقة قابلة للنقل',
  regionTag: 'any',
  language: 'ar' as const,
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
        count: 10,
        minutes: null,
        mix: [{ type: 'mcq', weight: 1 }],
        lockOnLeave: false,
      },
    ],
  },
}

let profileId = 0

const ctx = (id: string) => ({ params: Promise.resolve({ id }) })
const exportReq = (id: number | string) =>
  new Request(`http://localhost/api/exam-profiles/${id}/export`, ownerInit())
const importReq = (body: unknown) =>
  new Request(
    'http://localhost/api/exam-profiles/import',
    ownerInit({
      method: 'POST',
      headers: { 'content-type': 'application/json' },
      body: typeof body === 'string' ? body : JSON.stringify(body),
    }),
  )
const count = () => repo.listExamProfiles({ workspaceId: 'local' }).length
const exportedDoc = async () =>
  (await (await EXPORT.GET(exportReq(profileId), ctx(String(profileId)))).json()) as Record<
    string,
    // The document as JSON, before any validation: the tests corrupt it on purpose.
    // eslint-disable-next-line @typescript-eslint/no-explicit-any
    any
  >

beforeAll(async () => {
  const db = await import('@learning-hub/db')
  repo = db.examProfilesRepo
  profileId = repo.createExamProfile(DRAFT, { workspaceId: 'local' }).id
  EXPORT = await import('@/server/handlers/exam-profiles/[id]/export/route')
  IMPORT = await import('@/server/handlers/exam-profiles/import/route')
})

describe('GET /api/exam-profiles/[id]/export', () => {
  it('downloads a document with the format tag and an ASCII filename', async () => {
    const res = await EXPORT.GET(exportReq(profileId), ctx(String(profileId)))
    expect(res.status).toBe(200)
    expect(res.headers.get('content-type')).toContain('application/json')
    expect(res.headers.get('content-disposition')).toBe(
      'attachment; filename="portable-paper.v1.lh-exam-profile.json"',
    )
    const doc = (await res.json()) as Record<string, unknown>
    expect(doc.format).toBe('lh-exam-profile')
    expect(doc.formatVersion).toBe(1)
    expect(doc.nameAr).toBe('ورقة قابلة للنقل')
  })

  it('carries no id, version, archive stamp or attempt data', async () => {
    const doc = await exportedDoc()
    for (const key of ['id', 'version', 'archivedAt', 'createdAt', 'updatedAt', 'attempts']) {
      expect(doc, `export must not carry ${key}`).not.toHaveProperty(key)
    }
    expect(JSON.stringify(doc)).not.toContain('attempt')
  })

  it('answers 404 for an unknown profile and 400 for a bad id', async () => {
    expect((await EXPORT.GET(exportReq(999999), ctx('999999'))).status).toBe(404)
    expect((await EXPORT.GET(exportReq('abc'), ctx('abc'))).status).toBe(400)
  })

  it('refuses an anonymous request', async () => {
    const res = await EXPORT.GET(
      new Request(`http://localhost/api/exam-profiles/${profileId}/export`),
      ctx(String(profileId)),
    )
    expect([401, 403]).toContain(res.status)
  })
})

describe('POST /api/exam-profiles/import', () => {
  it('round-trips an exported profile into a new, equal one', async () => {
    const before = count()
    const res = await IMPORT.POST(importReq(await exportedDoc()))
    expect(res.status).toBe(201)
    const body = (await res.json()) as { profile: { id: number; config: unknown } }
    expect(body.profile.id).not.toBe(profileId)
    expect(body.profile.config).toEqual(DRAFT.config)
    expect(count()).toBe(before + 1)
  })

  it('refuses a newer format version with 422 and both numbers named', async () => {
    const doc = await exportedDoc()
    const before = count()
    const res = await IMPORT.POST(importReq({ ...doc, formatVersion: 2 }))
    expect(res.status).toBe(422)
    const body = (await res.json()) as { code: string; params: Record<string, number> }
    expect(body.code).toBe('format_version_newer')
    expect(body.params).toEqual({ found: 2, supported: 1 })
    expect(count()).toBe(before)
  })

  it('lists the violation for a corrupted document and writes nothing', async () => {
    const doc = await exportedDoc()
    delete doc.config
    const before = count()
    const res = await IMPORT.POST(importReq(doc))
    expect(res.status).toBe(400)
    const body = (await res.json()) as { code: string; violations: Array<{ path: string }> }
    expect(body.code).toBe('invalid_profile')
    expect(body.violations.map((v) => v.path)).toEqual(['config'])
    expect(count()).toBe(before)
  })

  it('lists the paper rule a well-shaped but invalid file breaks', async () => {
    const doc = await exportedDoc()
    doc.config.timing.totalMinutes = 60
    doc.config.sections[0].minutes = 20
    const before = count()
    const res = await IMPORT.POST(importReq(doc))
    expect(res.status).toBe(400)
    const body = (await res.json()) as { violations: Array<{ code: string; messageKey: string }> }
    expect(body.violations.map((v) => v.code)).toEqual(['section_minutes_not_total'])
    expect(body.violations[0].messageKey).toBe('exam.profile.error.section_minutes_not_total')
    expect(count()).toBe(before)
  })

  it('creates a preset-linked file as that preset copy', async () => {
    const doc = await exportedDoc()
    const res = await IMPORT.POST(importReq({ ...doc, presetId: 'proposal-arabic-mcq' }))
    expect(res.status).toBe(201)
    const body = (await res.json()) as {
      profile: { origin: string; presetId: string | null }
      presetLink: string | null
      presetLinkDropped: boolean
    }
    expect(body.profile.origin).toBe('preset')
    expect(body.profile.presetId).toBe('proposal-arabic-mcq')
    expect(body.presetLink).toBe('proposal-arabic-mcq')
    expect(body.presetLinkDropped).toBe(false)
  })

  it('rejects a body that is not JSON at all', async () => {
    const res = await IMPORT.POST(importReq('{ not json'))
    expect(res.status).toBe(400)
    expect(((await res.json()) as { error: string }).error).toContain('valid JSON')
  })

  it('rejects a document over the body limit', async () => {
    const res = await IMPORT.POST(importReq('x'.repeat(300 * 1024)))
    expect(res.status).toBe(413)
  })

  it('refuses an anonymous request and writes nothing', async () => {
    const before = count()
    const res = await IMPORT.POST(
      new Request('http://localhost/api/exam-profiles/import', {
        method: 'POST',
        headers: { 'content-type': 'application/json' },
        body: JSON.stringify({ format: 'lh-exam-profile', formatVersion: 1 }),
      }),
    )
    expect([401, 403]).toContain(res.status)
    expect(count()).toBe(before)
  })
})
