/** Lane L7: the date watcher against a real db (spec 14.116 ADT-001, ADT-002). */
import { mkdtempSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { describe, expect, it } from 'vitest'
import { RunGuard, type PlannedAction } from '@learning-hub/core/automations'
import * as auto from '../src/repos/automations'
import { addFormField, createForm, recordSubmission } from '../src/repos/forms'
import { formSubmissions } from '../src/schema'
import { tickDateWatchers, upcomingForRule, noRunQuota } from '../src/automation-engine'
import { eq } from 'drizzle-orm'

async function setup() {
  const { initDb } = await import('../src/index')
  const db = await initDb({ path: join(mkdtempSync(join(tmpdir(), 'l7d-')), 'db.sqlite') })
  const form = createForm(
    {
      databaseId: 'db1',
      workspaceId: 'w',
      ownerId: 'u',
      title: 'Booking',
      settings: { identity: 'anonymous', consentText: 'x', timezone: 'UTC' },
    },
    db,
  )
  addFormField(
    form.id,
    {
      propertyId: 'p1',
      propertyType: 'date',
      label: 'When',
      help: '',
      required: false,
      readOnly: false,
      position: 0,
      sectionId: null,
      defaultValue: null,
      rules: {},
    },
    db,
  )
  return { db, form }
}
const submit = (db: never, formId: string, day: string) => {
  const out = recordSubmission(
    { formId, formVersionId: null, databaseId: 'db1', values: { fld: day } },
    db,
  )
  if (out.kind !== 'created') throw new Error('not created')
  return out.submission
}
const rule = (formId: string, over: Record<string, unknown> = {}) => ({
  name: 'Remind',
  trigger: {
    type: 'date_field',
    formId,
    field: 'fld',
    offsetDays: 3,
    direction: 'before',
    hour: 9,
    ...over,
  },
  conditions: [],
  actions: [{ type: 'send_notification', params: { title: 'Soon {{payload.day}}' } }],
})

describe('date watcher tick', () => {
  it('fires once per response per date, only after the rule existed, and renders the day', async () => {
    const { db, form } = await setup()
    const sub = submit(db as never, form.id, '2026-12-10')
    const r = auto.createRule(
      { workspaceId: 'w', ownerId: 'u', draft: rule(form.id), now: 1000 },
      db,
    )
    auto.setEnabled(r.id, true, db, 2000)
    const seen: PlannedAction[] = []
    const o = {
      runQuota: noRunQuota,
      executor: async (a: PlannedAction) => (seen.push(a), { ok: true }),
      guard: new RunGuard(),
    }
    const at = Date.parse('2026-12-07T09:30:00Z')
    // Before the moment: nothing.
    expect((await tickDateWatchers({ ...o, now: at - 3_600_000 }, db)).ran).toBe(0)
    expect((await tickDateWatchers({ ...o, now: at }, db)).ran).toBe(1)
    // A second tick, even much later, never repeats it.
    expect((await tickDateWatchers({ ...o, now: at + 60_000 }, db)).ran).toBe(0)
    expect(seen).toHaveLength(1)
    expect(sub.id).toBeTruthy()
    expect(seen[0]!.params.title).toBe('Soon 2026-12-10')
  })

  it('an edited date re-arms forward and a deleted response cancels its pending fire', async () => {
    const { db, form } = await setup()
    const a = submit(db as never, form.id, '2026-12-10')
    const b = submit(db as never, form.id, '2026-12-20')
    const r = auto.createRule(
      { workspaceId: 'w', ownerId: 'u', draft: rule(form.id), now: 1000 },
      db,
    )
    auto.setEnabled(r.id, true, db, 2000)
    const o = { runQuota: noRunQuota, executor: async () => ({ ok: true }), guard: new RunGuard() }
    const t1 = Date.parse('2026-12-07T09:30:00Z')
    expect((await tickDateWatchers({ ...o, now: t1 }, db)).ran).toBe(1)
    // Edit a's date later: it re-arms for its new moment. Delete b: it never fires.
    db.update(formSubmissions)
      .set({ values: { fld: '2026-12-12' } })
      .where(eq(formSubmissions.id, a.id))
      .run()
    db.delete(formSubmissions).where(eq(formSubmissions.id, b.id)).run()
    expect(
      (await tickDateWatchers({ ...o, now: Date.parse('2026-12-08T10:00:00Z') }, db)).ran,
    ).toBe(0)
    expect(
      (await tickDateWatchers({ ...o, now: Date.parse('2026-12-09T09:30:00Z') }, db)).ran,
    ).toBe(1)
    expect(
      (await tickDateWatchers({ ...o, now: Date.parse('2026-12-17T09:30:00Z') }, db)).ran,
    ).toBe(0)
  })

  it('lists upcoming fires with the form zone', async () => {
    const { db, form } = await setup()
    for (let i = 10; i < 25; i++) submit(db as never, form.id, `2027-03-${i}`)
    const r = auto.createRule(
      { workspaceId: 'w', ownerId: 'u', draft: rule(form.id), now: 1000 },
      db,
    )
    const up = upcomingForRule(r, Date.parse('2027-01-01T00:00:00Z'), db)
    expect(up.zone).toBe('UTC')
    expect(up.fires).toHaveLength(10)
  })

  it('stays quiet when the form is gone and refuses a bad offset at create', async () => {
    const { db } = await setup()
    const r = auto.createRule({ workspaceId: 'w', ownerId: 'u', draft: rule('nope'), now: 1 }, db)
    auto.setEnabled(r.id, true, db, 2)
    const o = { runQuota: noRunQuota, executor: async () => ({ ok: true }), guard: new RunGuard() }
    expect((await tickDateWatchers({ ...o, now: 1e13 }, db)).ran).toBe(0)
    expect(() =>
      auto.createRule(
        { workspaceId: 'w', ownerId: 'u', draft: rule('f', { offsetDays: 400 }) },
        db,
      ),
    ).toThrow()
  })
})
