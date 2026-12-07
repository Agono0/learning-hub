/**
 * Field editor API tests (bundle 9 slice 9b-5): editing one field (FFM-002),
 * reordering (FFM-004), and refusals that leave the form unchanged.
 */
import { type Body, type RouteModules, routes } from './helpers/json'
import { beforeAll, describe, expect, it } from 'vitest'
import { mkdtempSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { ownerHeaders, ownerActorId } from './helpers/principal'
import { seatWorkspace } from './helpers/workspace-fixture'

const Req = (u: string | URL, init: RequestInit = {}) =>
  new Request(u, {
    ...init,
    headers: { ...ownerHeaders(), ...(init.headers as Record<string, string> | undefined) },
  })

process.env.LEARNING_HUB_DB = join(mkdtempSync(join(tmpdir(), 'lh-forms-fields-')), 'forms.db')

const url = (p: string) => `http://localhost${p}`
const json = (method: string, body: unknown) => ({
  method,
  headers: { 'content-type': 'application/json' },
  body: JSON.stringify(body),
})
const readJson = async (res: Response) => (await res.json()) as Body

let H: RouteModules
beforeAll(async () => {
  // Creating a form checks the caller's seat in the workspace it names, so the id this file
  // creates in has a row behind it.
  seatWorkspace('ws-f')
  H = routes({
    forms: await import('@/server/handlers/forms/route'),
    form: await import('@/server/handlers/forms/[id]/route'),
    fields: await import('@/server/handlers/forms/[id]/fields/route'),
    one: await import('@/server/handlers/forms/[id]/fields/[fieldId]/route'),
    order: await import('@/server/handlers/forms/[id]/fields/order/route'),
  })
})

const properties = [
  { id: 'p1', name: 'Name', type: 'text', config: {}, position: 'a', deletedAt: null },
  { id: 'p2', name: 'Age', type: 'number', config: {}, position: 'b', deletedAt: null },
]

async function formWithTwoFields() {
  const form = await readJson(
    await H.forms.POST(
      Req(
        url('/api/forms'),
        json('POST', {
          databaseId: 'db-f',
          workspaceId: 'ws-f',
          ownerId: ownerActorId(),
          title: 'T',
          properties,
        }),
      ),
    ),
  )
  const add = async (propertyId: string, propertyType: string, label: string) =>
    (await readJson(
      await H.fields.POST(
        Req(url(`/api/forms/${form.id}/fields`), json('POST', { propertyId, propertyType, label })),
      ),
    )) as { id: string }
  const a = await add('p1', 'text', 'Name')
  const b = await add('p2', 'number', 'Age')
  return { formId: form.id as string, a: a.id, b: b.id }
}

describe('PATCH field', () => {
  it('edits label and rules', async () => {
    const { formId, a } = await formWithTwoFields()
    const res = await H.one.PATCH(
      Req(
        url(`/api/forms/${formId}/fields/${a}`),
        json('PATCH', { label: 'Full name', required: true, rules: { maxChars: 10 } }),
      ),
    )
    expect(res.status).toBe(200)
    const body = await readJson(res)
    expect(body.label).toBe('Full name')
    expect(body.required).toBe(true)
  })
  it('refuses a property or type change', async () => {
    const { formId, a } = await formWithTwoFields()
    const res = await H.one.PATCH(
      Req(url(`/api/forms/${formId}/fields/${a}`), json('PATCH', { propertyId: 'p2' })),
    )
    expect(res.status).toBe(400)
  })
  it('404s for an unknown field', async () => {
    const { formId } = await formWithTwoFields()
    const res = await H.one.PATCH(
      Req(url(`/api/forms/${formId}/fields/nope`), json('PATCH', { label: 'x' })),
    )
    expect(res.status).toBe(404)
  })
})

describe('DELETE field', () => {
  it('removes the field the caller names and leaves the rest', async () => {
    const { formId, a, b } = await formWithTwoFields()
    const res = await H.fields.DELETE(Req(url(`/api/forms/${formId}/fields?fieldId=${a}`)))
    expect(res.status).toBe(200)
    expect(await readJson(res)).toEqual({ deleted: true })
    const list = await readJson(await H.form.GET(Req(url(`/api/forms/${formId}`))))
    expect(list.fields.map((f: { id: string }) => f.id)).toEqual([b])
  })

  it('404s for a field that belongs to another form and deletes nothing', async () => {
    const first = await formWithTwoFields()
    const second = await formWithTwoFields()
    const res = await H.fields.DELETE(
      Req(url(`/api/forms/${first.formId}/fields?fieldId=${second.a}`)),
    )
    expect(res.status).toBe(404)
    const list = await readJson(await H.form.GET(Req(url(`/api/forms/${first.formId}`))))
    expect(list.fields.map((f: { id: string }) => f.id)).toEqual([first.a, first.b])
  })
})

describe('POST order', () => {
  it('reorders with the exact id set', async () => {
    const { formId, a, b } = await formWithTwoFields()
    const res = await H.order.POST(
      Req(url(`/api/forms/${formId}/fields/order`), json('POST', { ids: [b, a] })),
    )
    expect(res.status).toBe(200)
    const body = await readJson(res)
    expect(body.fields.map((f: { id: string }) => f.id)).toEqual([b, a])
  })
  it('refuses a partial or invented list and keeps the order', async () => {
    const { formId, a, b } = await formWithTwoFields()
    for (const ids of [[a], [a, a], [a, 'zzz']]) {
      const res = await H.order.POST(
        Req(url(`/api/forms/${formId}/fields/order`), json('POST', { ids })),
      )
      expect(res.status).toBe(400)
    }
    const list = await readJson(await H.form.GET(Req(url(`/api/forms/${formId}`))))
    const got = list.fields.map((f: { id: string }) => f.id)
    expect(got).toEqual([a, b])
  })
})
