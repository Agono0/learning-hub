/** Lane L7: the date watcher routes (picker sources and the upcoming list). */
import { mkdtempSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { beforeAll, expect, it } from 'vitest'
import { ownerHeaders, ownerActorId } from './helpers/principal'
import { seatWorkspace } from './helpers/workspace-fixture'

const Req = (u: string | URL, init: RequestInit = {}) =>
  new Request(u, {
    ...init,
    headers: { ...ownerHeaders(), ...(init.headers as Record<string, string> | undefined) },
  })
process.env.LEARNING_HUB_DB = join(mkdtempSync(join(tmpdir(), 'l7-date-')), 'db.sqlite')
// eslint-disable-next-line @typescript-eslint/no-explicit-any -- handler modules are loaded dynamically after the env var is set
let H: Record<string, any>
const req = (path: string, method = 'GET', body?: unknown) =>
  Req(`http://localhost/api/${path}`, {
    method,
    headers: body === undefined ? {} : { 'content-type': 'application/json' },
    body: body === undefined ? undefined : JSON.stringify(body),
  })
const ctx = (id: string) => ({ params: Promise.resolve({ id }) })
beforeAll(async () => {
  seatWorkspace('w-date')
  H = {
    auto: await import('@/server/handlers/automations/route'),
    sources: await import('@/server/handlers/automations/date-sources/route'),
    upcoming: await import('@/server/handlers/automations/[id]/upcoming/route'),
    db: await import('@learning-hub/db'),
  }
})

it('offers only forms with a date question, then lists upcoming fires for a rule', async () => {
  const { createForm, addFormField, recordSubmission } = H.db
  const mk = (title: string, type: string) => {
    const f = createForm(
      {
        databaseId: 'd',
        workspaceId: 'w-date',
        ownerId: ownerActorId(),
        title,
        settings: { timezone: 'Africa/Cairo' },
      },
      undefined,
    )
    const fld = addFormField(
      f.id,
      {
        propertyId: 'p',
        propertyType: type,
        label: 'When',
        help: '',
        required: false,
        readOnly: false,
        position: 0,
        sectionId: null,
        defaultValue: null,
        rules: {},
      },
      undefined,
    )
    return { f, fld }
  }
  const a = mk('Booking', 'date')
  mk('Survey', 'text')
  const res = await H.sources.GET(req('automations/date-sources?workspaceId=w-date'))
  const { sources } = await res.json()
  expect(sources.map((s: { title: string }) => s.title)).toEqual(['Booking'])
  expect(sources[0].zone).toBe('Africa/Cairo')

  recordSubmission({
    formId: a.f.id,
    formVersionId: null,
    databaseId: 'd',
    values: { [a.fld.id]: '2099-05-10' },
  })
  const created = await H.auto.POST(
    req('automations', 'POST', {
      workspaceId: 'w-date',
      actorId: ownerActorId(),
      rule: {
        name: 'Remind',
        trigger: {
          type: 'date_field',
          formId: a.f.id,
          field: a.fld.id,
          offsetDays: 2,
          direction: 'before',
          hour: 9,
        },
        conditions: [],
        actions: [{ type: 'send_notification', params: { title: 'x' } }],
      },
    }),
  )
  const { rule } = await created.json()
  const up = await H.upcoming.GET(
    req(`automations/${rule.id}/upcoming?workspaceId=w-date`),
    ctx(rule.id),
  )
  const body = await up.json()
  expect(body.zone).toBe('Africa/Cairo')
  expect(body.fires).toHaveLength(1)
  expect(body.fires[0].day).toBe('2099-05-10')
  // Another workspace cannot read it.
  const other = await H.upcoming.GET(
    req(`automations/${rule.id}/upcoming?workspaceId=other`),
    ctx(rule.id),
  )
  expect(other.status).toBe(404)
})

it('rejects an out-of-range offset when creating a date rule', async () => {
  const res = await H.auto.POST(
    req('automations', 'POST', {
      workspaceId: 'w-date',
      actorId: ownerActorId(),
      rule: {
        name: 'Bad',
        trigger: {
          type: 'date_field',
          formId: 'f',
          field: 'x',
          offsetDays: 999,
          direction: 'before',
          hour: 9,
        },
        conditions: [],
        actions: [{ type: 'send_notification', params: { title: 'x' } }],
      },
    }),
  )
  expect(res.status).toBe(422)
})
