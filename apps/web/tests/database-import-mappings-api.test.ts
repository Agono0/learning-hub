/** DBS-312: remembered import mappings through the scoped routes. */
import { ownerHeaders } from './helpers/principal'
import { mkdtempSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { beforeAll, expect, it } from 'vitest'
process.env.LEARNING_HUB_DB = join(mkdtempSync(join(tmpdir(), 'mapmem-api-')), 'db.sqlite')
// eslint-disable-next-line @typescript-eslint/no-explicit-any
let H: Record<string, any>
const req = (path: string, method = 'GET', body?: unknown) =>
  new Request(`http://localhost/api/${path}`, {
    method,
    headers: {
      ...ownerHeaders(),
      ...(body === undefined ? {} : { 'content-type': 'application/json' }),
    },
    body: body === undefined ? undefined : JSON.stringify(body),
  })
const ctx = (id: string) => ({ params: Promise.resolve({ id }) })
beforeAll(async () => {
  H = {
    root: await import('@/server/handlers/databases/route'),
    props: await import('@/server/handlers/databases/[id]/properties/route'),
    imp: await import('@/server/handlers/databases/[id]/import/route'),
    maps: await import('@/server/handlers/databases/[id]/import/mappings/route'),
    workspaces: await import('@/server/handlers/workspaces/route'),
  }
})

it('remembers a committed mapping, applies it, goes stale when the property is trashed, and clears', async () => {
  const { workspace: w } = await (
    await H.workspaces.POST(req('workspaces', 'POST', { action: 'create', name: 'Mem' }))
  ).json()
  const scope = `workspaceId=${w.id}`
  const { database: d } = await (
    await H.root.POST(req(`databases?${scope}`, 'POST', { title: 'Books' }))
  ).json()
  const added = await (
    await H.props.POST(
      req(`databases/${d.id}/properties?${scope}`, 'POST', {
        action: 'add',
        name: 'Qty',
        type: 'number',
      }),
      ctx(d.id),
    )
  ).json()
  const qty = added.database.properties.find((p: { name: string }) => p.name === 'Qty').id
  const header = ['Book', 'Count']
  const recall = async () =>
    (
      await (
        await H.maps.POST(
          req(`databases/${d.id}/import/mappings?${scope}`, 'POST', { action: 'recall', header }),
          ctx(d.id),
        )
      ).json()
    ).recall
  expect((await recall()).status).toBe('none')
  const input = {
    source: 'Book,Count\nA,2',
    header: true,
    mapping: [d.properties[0].id, qty],
    locale: { decimal: '.', dateOrder: 'iso' },
    onDuplicate: 'skip',
    createOptions: false,
  }
  const preview = await (
    await H.imp.POST(req(`databases/${d.id}/import?${scope}`, 'POST', input), ctx(d.id))
  ).json()
  expect(preview.committed).toBe(false)
  // A preview alone remembers nothing.
  expect((await recall()).status).toBe('none')
  await H.imp.POST(
    req(`databases/${d.id}/import?${scope}`, 'POST', {
      ...input,
      fingerprint: preview.plan.fingerprint,
    }),
    ctx(d.id),
  )
  const applied = await recall()
  expect(applied).toEqual({ status: 'applied', mapping: [d.properties[0].id, qty] })
  const list = await (
    await H.maps.GET(req(`databases/${d.id}/import/mappings?${scope}`), ctx(d.id))
  ).json()
  expect(list.mappings).toMatchObject([{ columns: header, mapped: 2 }])
  // Trash the property: the memory must not be applied.
  await H.props.POST(
    req(`databases/${d.id}/properties?${scope}`, 'POST', { action: 'trash', id: qty }),
    ctx(d.id),
  )
  const stale = await recall()
  expect(stale.status).toBe('stale')
  expect(stale.differences[0]).toMatchObject({ index: 1, reason: 'property_missing' })
  const cleared = await (
    await H.maps.POST(
      req(`databases/${d.id}/import/mappings?${scope}`, 'POST', { action: 'clear' }),
      ctx(d.id),
    )
  ).json()
  expect(cleared.removed).toBe(1)
  expect((await recall()).status).toBe('none')
})
