/**
 * What a workspace key may do on the exam surface, and what it may never do.
 *
 * A key pinned to one workspace reads that workspace's profiles, sittings and scores, and sees
 * nothing of another's. It never sees answer content - a closed sitting's review, an offline pack -
 * and never writes a sitting: those ask for a signed-in session, because a review and a pack carry
 * the paper's answers, and a sitting records an attempt against a person. A person at the keyboard
 * still does all of it, which the session half of each case below shows.
 */
import { mkdtempSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { beforeAll, describe, expect, it } from 'vitest'
import { makeTestOwner, sessionOwner, type TestOwner } from './helpers/principal'
import { examCertificates, examDisputes, examQuestionFlags } from '@learning-hub/db/schema'

process.env.LEARNING_HUB_DB = join(mkdtempSync(join(tmpdir(), 'lh-exam-ws-')), 'r.db')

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
        { cardId: 2, sectionId: 's', type: 'typed', prompt: 'Q2', accepted: ['كتاب'] },
      ],
    },
  ],
}

let owner: TestOwner
/** The owner at the keyboard, in HOME: the caller the session-only routes admit. */
let learner: TestOwner
let HOME: string
let OTHER: string
let homeKey: string
let otherKey: string
/** A key minted with the sitting scope, which still may not sit: the route is session-only. */
let writeKey: string
let profileId: number
let runningId: number
let submittedId: number
let discardId: number
let packId: number
let config: unknown
let ATTEMPTS: typeof import('../src/server/handlers/exam-attempts/route')
let PROFILES: typeof import('../src/server/handlers/exam-profiles/route')
let PROFILE: typeof import('../src/server/handlers/exam-profiles/[id]/route')
let STARTS: typeof import('../src/server/handlers/exam-profiles/[id]/attempts/route')
let PACKS: typeof import('../src/server/handlers/exam-packs/[id]/route')
let DISPUTES: typeof import('../src/server/handlers/exam-attempts/disputes/route')
let CERTIFICATES: typeof import('../src/server/handlers/exam-attempts/certificates/route')

/** A request carrying one workspace's key. */
function keyRequest(key: string, path: string, init: RequestInit = {}): Request {
  return new Request(`http://localhost:3000${path}`, {
    ...init,
    headers: { ...owner.bearer(key), ...(init.headers as Record<string, string>) },
  })
}

const json = (body: unknown): RequestInit => ({
  method: 'POST',
  headers: { 'content-type': 'application/json' },
  body: JSON.stringify(body),
})

const ctx = (id: number) => ({ params: Promise.resolve({ id: String(id) }) })

beforeAll(async () => {
  const db = await import('@learning-hub/db')
  const { EXAM_PROFILE_PRESETS } = await import('@learning-hub/core/exam-profiles')
  owner = await makeTestOwner()
  const client = db.getDb()
  config = EXAM_PROFILE_PRESETS[0]!.config

  const tenant = (name: string) =>
    db.createWorkspace({
      name,
      creatorId: owner.actorId,
      creatorEmail: 'owner@example.test',
      creatorLanguage: 'en',
    }).workspaceId
  HOME = tenant('Home')
  OTHER = tenant('Other')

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

  // A person's session, pinned to HOME, for the routes a key may not reach.
  const { createVerifiedSession } = await import('@learning-hub/db/repos/owner-auth')
  learner = sessionOwner(
    owner.actorId,
    createVerifiedSession({
      actorId: owner.actorId,
      kind: 'browser',
      deviceLabel: 'exam scope suite',
      workspaceId: HOME,
    }).token,
  )

  writeKey = db.apiKeysRepo.createApiKey({
    workspaceId: HOME,
    principalId: owner.actorId,
    label: 'home-write',
    scopes: ['exam:write'],
  }).value

  const profile = db.examProfilesRepo.createExamProfile(
    {
      nameEn: 'Scope',
      nameAr: 'النطاق',
      regionTag: 'any',
      language: 'en',
      sourceNote: '',
      config: config as never,
    },
    { workspaceId: HOME },
  )
  profileId = profile.id

  const add = (status: 'running' | 'submitted', answers: unknown[], startedMs: number) =>
    client
      .insert(db.examAttempts)
      .values({
        workspaceId: HOME,
        profileId: profile.id,
        profileVersion: 1,
        configSnapshot: config as never,
        paper: paper as never,
        answers: answers as never,
        status,
        startedAt: iso(startedMs),
        endsAt: iso(startedMs + 3_600_000),
        submittedAt: status === 'running' ? null : iso(startedMs + 600_000),
        score:
          status === 'running' ? null : ({ points: 1, maxPoints: 2, fraction: 0.5 } as never),
        passed: status === 'running' ? null : false,
      })
      .returning()
      .get().id

  runningId = add('running', [], NOW)
  discardId = add('running', [], NOW)
  submittedId = add(
    'submitted',
    [
      { cardId: 1, value: 1, savedAtMs: NOW + 1000 },
      { cardId: 2, value: 'كتاب', savedAtMs: NOW + 2000 },
    ],
    NOW - 86_400_000,
  )

  packId = db.examPacksRepo.createExamPack(
    {
      profileId: profile.id,
      profileVersion: 1,
      seed: 1,
      paper: paper as never,
      configSnapshot: config as never,
      expiresAtMs: NOW + 3_600_000,
    },
    { workspaceId: HOME },
  ).id

  ATTEMPTS = await import('../src/server/handlers/exam-attempts/route')
  PROFILES = await import('../src/server/handlers/exam-profiles/route')
  PROFILE = await import('../src/server/handlers/exam-profiles/[id]/route')
  STARTS = await import('../src/server/handlers/exam-profiles/[id]/attempts/route')
  PACKS = await import('../src/server/handlers/exam-packs/[id]/route')
  DISPUTES = await import('../src/server/handlers/exam-attempts/disputes/route')
  CERTIFICATES = await import('../src/server/handlers/exam-attempts/certificates/route')
})

describe('a sitting read', () => {
  it('answers its own workspace and is not found from another', async () => {
    const home = await ATTEMPTS.GET(keyRequest(homeKey, `/api/exam-attempts?id=${submittedId}`))
    expect(home.status).toBe(200)
    const other = await ATTEMPTS.GET(keyRequest(otherKey, `/api/exam-attempts?id=${submittedId}`))
    expect(other.status).toBe(404)
  })

  it('refuses a key the review, in its own workspace as much as another', async () => {
    // A review shows the questions beside their answers, so a key never sees it, whichever
    // workspace the key is pinned to: the same rule that put `study.state` in front of a pack.
    for (const key of [homeKey, otherKey]) {
      const refused = await ATTEMPTS.GET(
        keyRequest(key, `/api/exam-attempts?id=${submittedId}&review=1`),
      )
      expect(refused.status).toBe(403)
      expect(await refused.json()).toMatchObject({ detail: { code: 'session_required' } })
    }
    const review = await ATTEMPTS.GET(
      learner.request(`/api/exam-attempts?id=${submittedId}&review=1`, { method: 'GET' }),
    )
    expect(review.status).toBe(200)
  })

  it('lists only the sittings of the workspace it acts in', async () => {
    const home = (await (
      await ATTEMPTS.GET(keyRequest(homeKey, '/api/exam-attempts?tzOffset=0'))
    ).json()) as { count: number }
    expect(home.count).toBe(3)
    const other = (await (
      await ATTEMPTS.GET(keyRequest(otherKey, '/api/exam-attempts?tzOffset=0'))
    ).json()) as { count: number }
    expect(other.count).toBe(0)
    const running = (await (
      await ATTEMPTS.GET(keyRequest(otherKey, '/api/exam-attempts?running=1'))
    ).json()) as { sittings: unknown[] }
    expect(running.sittings).toEqual([])
  })
})

describe('exam dispute and certificate reads', () => {
  it('only returns flags, disputes, and certificates in the caller workspace', async () => {
    const db = await import('@learning-hub/db')
    const { randomCodeBytes } = await import('@learning-hub/core/exam-profiles')
    const flag = db.examDisputesRepo.recordQuestionFlag(
      submittedId,
      {
        cardId: 1,
        kind: 'unclear',
        note: 'Review this answer',
        actor: { role: 'learner', id: owner.actorId },
      },
      HOME,
    )
    expect(flag.ok).toBe(true)
    const dispute = db.examDisputesRepo.openDisputeOnAttempt(
      submittedId,
      {
        cardId: 2,
        reason: 'The accepted answer is wrong',
        actor: { role: 'learner', id: owner.actorId },
      },
      HOME,
    )
    expect(dispute.ok).toBe(true)
    const certificate = db.examCertificatesRepo.issueCertificateForAttempt(submittedId, {
      workspaceId: HOME,
      rule: 'single_sitting',
      requirePassed: false,
      random: randomCodeBytes(16),
      issuedBy: owner.actorId,
    })
    expect(certificate.ok).toBe(true)

    db.getDb()
      .insert(examQuestionFlags)
      .values({
        attemptId: submittedId,
        workspaceId: OTHER,
        cardId: 1,
        kind: 'unclear',
        note: 'Other workspace row',
        createdAt: iso(NOW),
        createdBy: owner.actorId,
      })
      .run()
    db.getDb()
      .insert(examDisputes)
      .values({
        attemptId: submittedId,
        workspaceId: OTHER,
        cardId: 2,
        state: 'open',
        reason: 'Other workspace row',
        evidence: [],
        creditBefore: 0,
        openedBy: owner.actorId,
        openedAt: iso(NOW),
        createdAt: iso(NOW),
        updatedAt: iso(NOW),
      })
      .run()
    db.getDb()
      .insert(examCertificates)
      .values({
        attemptId: submittedId,
        workspaceId: OTHER,
        code: '00000000000000000000000000',
        examNameEn: 'Other workspace',
        examNameAr: 'فضاء آخر',
        issuerName: 'Other workspace',
        points: 1,
        maxPoints: 2,
        fraction: 0.5,
        rule: 'single_sitting',
        resultVersion: null,
        issuedAt: iso(NOW),
        issuedBy: owner.actorId,
        state: 'issued',
        revokedAt: null,
        revocationClass: null,
        createdAt: iso(NOW),
        updatedAt: iso(NOW),
      })
      .run()

    const homeDisputes = await DISPUTES.GET(
      keyRequest(homeKey, `/api/exam-attempts/disputes?attemptId=${submittedId}`),
    )
    expect(homeDisputes.status).toBe(200)
    const homeBody = (await homeDisputes.json()) as {
      flags: unknown[]
      disputes: unknown[]
      certificates: unknown[]
    }
    expect(homeBody.flags).toHaveLength(1)
    expect(homeBody.disputes).toHaveLength(1)
    expect(homeBody.certificates).toHaveLength(1)

    const otherDisputes = await DISPUTES.GET(
      keyRequest(otherKey, `/api/exam-attempts/disputes?attemptId=${submittedId}`),
    )
    expect(otherDisputes.status).toBe(404)

    const homeCertificates = await CERTIFICATES.GET(
      keyRequest(homeKey, `/api/exam-attempts/certificates?attemptId=${submittedId}`),
    )
    expect(homeCertificates.status).toBe(200)
    expect(
      ((await homeCertificates.json()) as { certificates: unknown[] }).certificates,
    ).toHaveLength(1)
    const otherCertificates = await CERTIFICATES.GET(
      keyRequest(otherKey, `/api/exam-attempts/certificates?attemptId=${submittedId}`),
    )
    expect(otherCertificates.status).toBe(404)
  })
})

describe('a sitting written', () => {
  it('refuses a key the answer write, and saves it from the owner session', async () => {
    const body = { answers: [{ cardId: 1, value: 1, savedAtMs: NOW }] }
    // A key that holds the sitting scope is still refused: the route is a session's, not a key's.
    const refused = await ATTEMPTS.PATCH(
      keyRequest(writeKey, `/api/exam-attempts?id=${runningId}`, json(body)),
    )
    expect(refused.status).toBe(403)
    expect(await refused.json()).toMatchObject({ detail: { code: 'session_required' } })
    // A key without the scope is refused before that, for the capability it lacks.
    const unprivileged = await ATTEMPTS.PATCH(
      keyRequest(homeKey, `/api/exam-attempts?id=${runningId}`, json(body)),
    )
    expect(unprivileged.status).toBe(403)
    expect(await unprivileged.json()).toMatchObject({ code: 'capability_missing' })
    const db = await import('@learning-hub/db')
    expect(db.examProfilesRepo.getExamAttempt(runningId, { workspaceId: HOME })?.answers).toEqual(
      [],
    )

    const saved = await ATTEMPTS.PATCH(
      learner.request(`/api/exam-attempts?id=${runningId}`, { method: 'PATCH', json: body }),
    )
    expect(saved.status).toBe(200)
    expect(
      db.examProfilesRepo.getExamAttempt(runningId, { workspaceId: HOME })?.answers,
    ).toHaveLength(1)
  })

  it('refuses a key the submit, and submits from the owner session', async () => {
    const body = { answers: [{ cardId: 1, value: 1, savedAtMs: NOW }] }
    const refused = await ATTEMPTS.POST(
      keyRequest(writeKey, `/api/exam-attempts?id=${runningId}`, json(body)),
    )
    expect(refused.status).toBe(403)
    expect(await refused.json()).toMatchObject({ detail: { code: 'session_required' } })
    const db = await import('@learning-hub/db')
    expect(db.examProfilesRepo.getExamAttempt(runningId, { workspaceId: HOME })?.status).toBe(
      'running',
    )

    const submitted = await ATTEMPTS.POST(
      learner.request(`/api/exam-attempts?id=${runningId}`, { method: 'POST', json: body }),
    )
    expect(submitted.status).toBe(200)
    expect(db.examProfilesRepo.getExamAttempt(runningId, { workspaceId: HOME })?.status).toBe(
      'submitted',
    )
  })

  it('refuses a key the discard, and discards from the owner session', async () => {
    const refused = await ATTEMPTS.DELETE(
      keyRequest(writeKey, `/api/exam-attempts?id=${discardId}`, { method: 'DELETE' }),
    )
    expect(refused.status).toBe(403)
    expect(await refused.json()).toMatchObject({ detail: { code: 'session_required' } })
    const db = await import('@learning-hub/db')
    expect(db.examProfilesRepo.getExamAttempt(discardId, { workspaceId: HOME })).not.toBeNull()

    const discarded = await ATTEMPTS.DELETE(
      learner.request(`/api/exam-attempts?id=${discardId}`, { method: 'DELETE' }),
    )
    expect(discarded.status).toBe(200)
    expect(db.examProfilesRepo.getExamAttempt(discardId, { workspaceId: HOME })).toBeNull()
  })
})

describe('the profile behind a sitting', () => {
  it('lists profiles and one profile only in their own workspace', async () => {
    const home = (await (await PROFILES.GET(keyRequest(homeKey, '/api/exam-profiles'))).json()) as {
      profiles: unknown[]
    }
    expect(home.profiles).toHaveLength(1)
    const other = (await (
      await PROFILES.GET(keyRequest(otherKey, '/api/exam-profiles'))
    ).json()) as { profiles: unknown[] }
    expect(other.profiles).toEqual([])

    const read = await PROFILE.GET(
      keyRequest(homeKey, `/api/exam-profiles/${profileId}`),
      ctx(profileId),
    )
    expect(read.status).toBe(200)
    const refused = await PROFILE.GET(
      keyRequest(otherKey, `/api/exam-profiles/${profileId}`),
      ctx(profileId),
    )
    expect(refused.status).toBe(404)
  })

  it('refuses a key the sitting start, and still scopes the read beside it', async () => {
    const refused = await STARTS.POST(
      keyRequest(writeKey, `/api/exam-profiles/${profileId}/attempts`, json({ deckIds: [1] })),
      ctx(profileId),
    )
    expect(refused.status).toBe(403)
    expect(await refused.json()).toMatchObject({ detail: { code: 'session_required' } })
    const listed = (await (
      await STARTS.GET(
        keyRequest(otherKey, `/api/exam-profiles/${profileId}/attempts`),
        ctx(profileId),
      )
    ).json()) as { attempts: unknown[] }
    expect(listed.attempts).toEqual([])
  })
})

describe('an offline pack', () => {
  it('is not a key read at all, whichever workspace the key is pinned to', async () => {
    // A pack carries the answer key, so the route asks `study.state`, a capability no scope maps
    // to: the refusal is the same for the key pinned to the workspace that owns the pack.
    for (const key of [homeKey, otherKey]) {
      const refused = await PACKS.GET(keyRequest(key, `/api/exam-packs/${packId}`), ctx(packId))
      expect(refused.status).toBe(403)
      expect(await refused.json()).toMatchObject({ code: 'capability_missing' })
    }
    const pack = await PACKS.GET(
      learner.request(`/api/exam-packs/${packId}`, { method: 'GET' }),
      ctx(packId),
    )
    expect(pack.status).toBe(200)
  })
})
