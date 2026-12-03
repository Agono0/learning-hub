/**
 * The L8 exam routes are persisted routes: every one of them refuses a
 * request with no principal (default-deny, PRM-080) and answers the owner.
 * The gate is the real requirePrincipal with real pairing (ownerHeaders),
 * never a stubbed authorizer.
 */
import { ownerHeaders } from './helpers/principal'
import { mkdtempSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { beforeAll, expect, it } from 'vitest'

process.env.LEARNING_HUB_DB = join(mkdtempSync(join(tmpdir(), 'examauth-')), 'db.sqlite')

let H: {
  profiles: typeof import('@/server/handlers/exam-profiles/route')
  profile: typeof import('@/server/handlers/exam-profiles/[id]/route')
  attempts: typeof import('@/server/handlers/exam-profiles/[id]/attempts/route')
  profileExport: typeof import('@/server/handlers/exam-profiles/[id]/export/route')
  profileImport: typeof import('@/server/handlers/exam-profiles/import/route')
  attempt: typeof import('@/server/handlers/exam-attempts/route')
  dates: typeof import('@/server/handlers/exam-dates/route')
  date: typeof import('@/server/handlers/exam-dates/[id]/route')
  calendars: typeof import('@/server/handlers/academic-calendars/route')
  calendar: typeof import('@/server/handlers/academic-calendars/[id]/route')
  packs: typeof import('@/server/handlers/exam-packs/route')
  pack: typeof import('@/server/handlers/exam-packs/[id]/route')
}

const ctx = (id: string) => ({ params: Promise.resolve({ id }) })
const anon = (path: string) => new Request(`http://localhost/api/${path}`)
const mine = (path: string) =>
  new Request(`http://localhost/api/${path}`, { headers: ownerHeaders() })

beforeAll(async () => {
  H = {
    profiles: await import('@/server/handlers/exam-profiles/route'),
    profile: await import('@/server/handlers/exam-profiles/[id]/route'),
    attempts: await import('@/server/handlers/exam-profiles/[id]/attempts/route'),
    profileExport: await import('@/server/handlers/exam-profiles/[id]/export/route'),
    profileImport: await import('@/server/handlers/exam-profiles/import/route'),
    attempt: await import('@/server/handlers/exam-attempts/route'),
    dates: await import('@/server/handlers/exam-dates/route'),
    date: await import('@/server/handlers/exam-dates/[id]/route'),
    calendars: await import('@/server/handlers/academic-calendars/route'),
    calendar: await import('@/server/handlers/academic-calendars/[id]/route'),
    packs: await import('@/server/handlers/exam-packs/route'),
    pack: await import('@/server/handlers/exam-packs/[id]/route'),
  }
})

const GETS: Array<[string, (req: Request) => Promise<Response>]> = []

it('every L8 exam route refuses an anonymous request', async () => {
  GETS.push(
    ['exam-profiles', (r) => H.profiles.GET(r)],
    ['exam-profiles/1', (r) => H.profile.GET(r, ctx('1'))],
    ['exam-profiles/1/attempts', (r) => H.attempts.GET(r, ctx('1'))],
    ['exam-profiles/1/export', (r) => H.profileExport.GET(r, ctx('1'))],
    ['exam-attempts', (r) => H.attempt.GET(r)],
    ['exam-dates', (r) => H.dates.GET(r)],
    ['exam-dates/1', (r) => H.date.GET(r, ctx('1'))],
    ['academic-calendars', (r) => H.calendars.GET(r)],
    ['academic-calendars/1', (r) => H.calendar.GET(r, ctx('1'))],
    ['exam-packs', (r) => H.packs.GET(r)],
    ['exam-packs/1', (r) => H.pack.GET(r, ctx('1'))],
  )
  for (const [name, call] of GETS) {
    const res = await call(anon(name))
    expect([401, 403], `${name} should refuse anonymously`).toContain(res.status)
  }
})

it('the same routes answer the owner', async () => {
  for (const [name, call] of GETS) {
    const res = await call(mine(name))
    // Any non-refusal status: a missing row or a bad query is a 4xx the
    // route itself chose, not the gate's.
    expect([401, 403], `${name} should not refuse the owner`).not.toContain(res.status)
  }
})

it('writes refuse anonymously too', async () => {
  const imported = await H.profileImport.POST(
    new Request('http://localhost/api/exam-profiles/import', {
      method: 'POST',
      headers: { 'content-type': 'application/json' },
      body: JSON.stringify({ format: 'lh-exam-profile', formatVersion: 1 }),
    }),
  )
  expect([401, 403]).toContain(imported.status)
  const res = await H.profiles.POST(
    new Request('http://localhost/api/exam-profiles', {
      method: 'POST',
      headers: { 'content-type': 'application/json' },
      body: JSON.stringify({ draft: {} }),
    }),
  )
  expect([401, 403]).toContain(res.status)
})
