/**
 * A learner can download an offline pack from the cards this app actually writes (#3088).
 *
 * Every studio in this app inserts `type: 'basic'` cards, and `db:seed` creates no cards at all, so
 * a deck built here is a deck of Q&A cards. The bundled presets used to ask for `mcq`, `typein` or
 * `cloze` only, so assembly refused the paper with `mix_empties_pool` and the packs page could not
 * produce a single pack. This drives the real handler with a real workspace, deck and cards rather
 * than a pool made to fit the presets, because a pool made to fit the presets is what hid the bug.
 */
import { mkdtempSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { beforeAll, describe, expect, it } from 'vitest'
import { EXAM_PROFILE_PRESETS } from '@learning-hub/core/exam-profiles'
import { makeTestOwner, type TestOwner } from './helpers/principal'

// A file of its own, like the other route suites. Sharing one database file between runs meant the
// workspace this suite creates each time counted against the five-per-24-hours creation limit, so
// after five runs the whole file failed in beforeAll with a ValidationError and every test skipped.
process.env.LEARNING_HUB_DB = join(mkdtempSync(join(tmpdir(), 'lh-exam-packs-')), 'db.sqlite')

let owner: TestOwner
let workspaceId: string
let key: string
let deckId: number
let PACKS: typeof import('../src/server/handlers/exam-packs/route')
let dbModule: typeof import('@learning-hub/db')

beforeAll(async () => {
  dbModule = await import('@learning-hub/db')
  owner = await makeTestOwner()
  workspaceId = dbModule.createWorkspace({
    // The suite shares one database file between runs, so the slug has to be new each time.
    name: `Packs ${Date.now().toString(36)}`,
    creatorId: owner.actorId,
    creatorEmail: 'owner@example.test',
    creatorLanguage: 'en',
  }).workspaceId
  key = dbModule.apiKeysRepo.createApiKey({
    workspaceId,
    principalId: owner.actorId,
    label: 'packs',
    scopes: ['deck:read'],
  }).value
  const db = dbModule.getDb()
  deckId = db
    .insert(dbModule.decks)
    .values({ name: `Learner deck ${Date.now().toString(36)}` })
    .returning()
    .all()[0]!.id
  const due = new Date().toISOString()
  for (let i = 0; i < 40; i += 1) {
    db.insert(dbModule.cards)
      .values({
        deckId,
        type: 'basic',
        content: { basic: { front: `Q${i}`, back: `A${i}` } } as never,
        due,
      })
      .run()
  }
  PACKS = await import('../src/server/handlers/exam-packs/route')
})

function profileFrom(config: unknown, name: string): number {
  return dbModule.examProfilesRepo.createExamProfile(
    {
      nameEn: name,
      nameAr: name,
      regionTag: 'any',
      language: 'en',
      sourceNote: '',
      config: config as never,
    },
    { workspaceId },
  ).id
}

async function download(profileId: number): Promise<{ status: number; body: unknown }> {
  const res = await PACKS.POST(
    new Request('http://localhost:3000/api/exam-packs', {
      method: 'POST',
      headers: { ...owner.bearer(key), 'content-type': 'application/json' },
      body: JSON.stringify({ profileId, deckIds: [deckId] }),
    }),
  )
  return { status: res.status, body: await res.json() }
}

describe('downloading an offline pack from a deck this app built', () => {
  for (const preset of EXAM_PROFILE_PRESETS) {
    it(`seals a pack for ${preset.id}`, async () => {
      const profileId = profileFrom(preset.config, preset.nameEn)
      const { status, body } = await download(profileId)
      expect(status, JSON.stringify(body)).toBe(201)
      expect((body as { pack: { id: number } }).pack.id).toBeGreaterThan(0)
    })
  }

  it('names the cards it needs when the deck really cannot fill the paper', async () => {
    // A section that admits only mcq cards against a deck of Q&A cards is the one case that should
    // still refuse - and the refusal has to say what is missing, not just carry the code.
    const profileId = profileFrom(
      {
        timing: { totalMinutes: 10, allowPause: true, randomSectionOrder: false },
        scoring: {
          pointsPerQuestion: 1,
          negativeFraction: 0,
          partialCredit: 'none',
          sectionWeights: null,
          passFraction: null,
          bands: [],
        },
        sections: [
          {
            id: 'choice',
            nameEn: 'Choice',
            nameAr: 'اختيار',
            count: 5,
            minutes: null,
            mix: [{ type: 'mcq', weight: 1 }],
            lockOnLeave: false,
          },
        ],
      },
      'Multiple choice only',
    )
    const { status, body } = await download(profileId)
    expect(status).toBe(409)
    const message = (body as { error: string }).error
    expect(message).toContain('mix_empties_pool')
    expect(message).toContain('No cards of the allowed types (mcq) are in the pool.')
  })
})
