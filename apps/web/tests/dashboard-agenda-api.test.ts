import { mkdtempSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { expect, it } from 'vitest'
import { OwnerRequest as Request } from './helpers/principal'
process.env.LEARNING_HUB_DB = join(mkdtempSync(join(tmpdir(), 'dashagenda-')), 'db.sqlite')
const req = (path: string, method = 'GET', body?: unknown) =>
  new Request(`http://localhost/api/${path}`, {
    method,
    headers: body === undefined ? {} : { 'content-type': 'application/json' },
    body: body === undefined ? undefined : JSON.stringify(body),
  })

type Dash = { agenda: Array<{ kind: string; titleKey: string }>; degraded?: string[] }

it('skips a soft agenda row for the day, rejects hard rows, and restores on undo', async () => {
  const dashboard = await import('@/server/handlers/dashboard/route')
  const skip = await import('@/server/handlers/dashboard/agenda-skip/route')
  const read = async () => (await (await dashboard.GET(req('dashboard'))).json()) as Dash

  const before = await read()
  // a fresh database has no journal entry, so the journal row is listed, with a message key
  expect(before.agenda.find((i) => i.kind === 'journal')?.titleKey).toBe('agenda.row.journal')
  expect(before.degraded).toBeUndefined()

  const skipped = await skip.POST(req('dashboard/agenda-skip', 'POST', { kind: 'journal' }))
  expect(skipped.status).toBe(200)
  expect((await read()).agenda.some((i) => i.kind === 'journal')).toBe(false)

  const restored = await skip.DELETE(req('dashboard/agenda-skip', 'DELETE', { kind: 'journal' }))
  expect(restored.status).toBe(200)
  expect((await restored.json()).restored).toBe(true)
  expect((await read()).agenda.some((i) => i.kind === 'journal')).toBe(true)

  for (const kind of ['review', 'exam', 'nope']) {
    const res = await skip.POST(req('dashboard/agenda-skip', 'POST', { kind }))
    expect(res.status, kind).toBe(400)
  }
  expect((await skip.POST(req('dashboard/agenda-skip', 'POST', { other: 1 }))).status).toBe(400)
})
it('reads "journaled today" on the local day the journal page writes (JRA-202)', async () => {
  const dashboard = await import('@/server/handlers/dashboard/route')
  const db = await import('@learning-hub/db')
  const { dayKey } = await import('@learning-hub/core')
  // A far-west offset whose local day is a different calendar day from UTC for half of the
  // clock. The row is written for exactly that local day, so the assertion holds at any hour.
  // 720 is UTC-12, the widest real zone in this direction; the query window is -840..720 in
  // `getTimezoneOffset` minutes, so 840 here would be a UTC-14 that does not exist and the
  // handler would rightly fall back to UTC (#3142).
  const tzOffset = 720
  const localToday = dayKey(new Date(), tzOffset)
  db.upsertJournalEntry({ date: localToday, smallWins: 'wrote today' })

  const local = (await (await dashboard.GET(req('dashboard?tzOffset=720'))).json()) as Dash
  expect(local.agenda.some((i) => i.kind === 'journal')).toBe(false)

  // Without the offset the handler falls back to the UTC day, which is the old behavior.
  const utc = (await (await dashboard.GET(req('dashboard'))).json()) as Dash
  if (localToday !== dayKey(new Date(), 0)) {
    expect(utc.agenda.some((i) => i.kind === 'journal')).toBe(true)
  }
})
