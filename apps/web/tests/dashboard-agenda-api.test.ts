import { mkdtempSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { expect, it } from 'vitest'
import { ownerHeaders } from './helpers/principal'

const Req = (u: string | URL, init: RequestInit = {}) =>
  new Request(u, {
    ...init,
    headers: { ...ownerHeaders(), ...(init.headers as Record<string, string> | undefined) },
  })
process.env.LEARNING_HUB_DB = join(mkdtempSync(join(tmpdir(), 'dashagenda-')), 'db.sqlite')
const req = (path: string, method = 'GET', body?: unknown) =>
  Req(`http://localhost/api/${path}`, {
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
