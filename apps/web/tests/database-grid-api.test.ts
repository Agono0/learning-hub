/** DBS-228: multi-cell paste and fill through the batched cells route. */
import { type RouteModules, routes } from './helpers/json'
import { ownerHeaders } from './helpers/principal'
import { mkdtempSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { beforeAll, expect, it } from 'vitest'
process.env.LEARNING_HUB_DB = join(mkdtempSync(join(tmpdir(), 'grid-api-')), 'db.sqlite')
let H: RouteModules
let dbm: typeof import('@learning-hub/db')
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
  dbm = await import('@learning-hub/db')
  H = routes({
    root: await import('@/server/handlers/databases/route'),
    cells: await import('@/server/handlers/databases/[id]/cells/route'),
    rows: await import('@/server/handlers/databases/[id]/rows/route'),
    props: await import('@/server/handlers/databases/[id]/properties/route'),
    workspaces: await import('@/server/handlers/workspaces/route'),
  })
})
async function setup() {
  const { workspace: w } = await (
    await H.workspaces.POST(req('workspaces', 'POST', { action: 'create', name: 'Grid' }))
  ).json()
  const scope = `workspaceId=${w.id}`
  const { database: d } = await (
    await H.root.POST(req(`databases?${scope}`, 'POST', { title: 'Grid' }))
  ).json()
  await H.props.POST(
    req(`databases/${d.id}/properties?${scope}`, 'POST', {
      action: 'add',
      name: 'Qty',
      type: 'number',
    }),
    ctx(d.id),
  )
  const state = () => dbm.getStoredDatabase(d.id, w.id)
  const [title, qty] = state().properties
  for (const t of ['A', 'B', 'C'])
    await H.rows.POST(req(`databases/${d.id}/rows?${scope}`, 'POST', { title: t }), ctx(d.id))
  const post = async (body: unknown, expectStatus = 200) => {
    const res = await H.cells.POST(req(`databases/${d.id}/cells?${scope}`, 'POST', body), ctx(d.id))
    expect(res.status).toBe(expectStatus)
    return res.json()
  }
  return { w, d, scope, state, title, qty, post }
}
const rowIds = (s: ReturnType<typeof dbm.getStoredDatabase>) =>
  s.rows.filter((r) => r.deletedAt === null).map((r) => r.id)
const valueOf = (s: ReturnType<typeof dbm.getStoredDatabase>, rowId: string, propId: string) => {
  const row = s.rows.find((r) => r.id === rowId)!
  return propId === s.properties[0].id ? row.title : (row.values[propId] ?? null)
}

it('pastes a range, reports bad cells, leaves them unchanged and undoes in one step', async () => {
  const { state, title, qty, post } = await setup()
  const ids = rowIds(state()).slice(1)
  const input = {
    op: 'paste',
    text: 'x\t1,5\ny\tnope',
    rowIds: ids,
    propertyIds: [title.id, qty.id],
    locale: { decimal: ',', dateOrder: 'iso' },
  }
  const preview = await post(input)
  expect(preview.committed).toBe(false)
  expect(preview.plan.issues).toEqual([
    expect.objectContaining({ row: 2, column: 2, reason: 'bad_number' }),
  ])
  const done = await post({ ...input, fingerprint: preview.plan.fingerprint })
  expect(done.committed).toBe(true)
  const s = state()
  expect(valueOf(s, ids[0], title.id)).toBe('x')
  expect(valueOf(s, ids[0], qty.id)).toBe(1.5)
  expect(valueOf(s, ids[1], title.id)).toBe('y')
  expect(valueOf(s, ids[1], qty.id)).toBeNull()
  await post({ undoToken: done.undoToken })
  const back = state()
  expect(valueOf(back, ids[0], title.id)).toBe('B')
  expect(valueOf(back, ids[0], qty.id)).toBeNull()
  expect(valueOf(back, ids[1], title.id)).toBe('C')
  // A used token is gone.
  expect((await post({ undoToken: done.undoToken }, 400)).error ?? '').not.toBe('')
})

it('appends rows when the paste is taller and refuses a paste that is too wide', async () => {
  const { state, title, qty, post } = await setup()
  const last = rowIds(state()).slice(-1)
  const input = {
    op: 'paste',
    text: 'p\t1\nq\t2\nr\t3',
    rowIds: last,
    propertyIds: [title.id, qty.id],
  }
  const preview = await post(input)
  expect(preview.plan.newRows).toBe(2)
  const done = await post({ ...input, fingerprint: preview.plan.fingerprint })
  expect(rowIds(state())).toHaveLength(5)
  expect(state().rows.some((r) => r.title === 'r')).toBe(true)
  await post({ undoToken: done.undoToken })
  expect(rowIds(state())).toHaveLength(3)
  // Three columns into two visible properties: add the property first.
  const wide = await post({ ...input, text: 'a\t1\tz', rowIds: last }, 400)
  expect(JSON.stringify(wide)).toMatch(/Add the property first/i)
})

it('fills down and across, as a series for numbers with the series flag', async () => {
  const { state, title, qty, post } = await setup()
  const [a, b, c] = rowIds(state())
  await post({ op: 'paste', text: '5', rowIds: [a], propertyIds: [qty.id] }).then((p) =>
    post({
      op: 'paste',
      text: '5',
      rowIds: [a],
      propertyIds: [qty.id],
      fingerprint: p.plan.fingerprint,
    }),
  )
  const fill = {
    op: 'fill',
    direction: 'down',
    rowIds: [a, b, c],
    propertyIds: [qty.id],
    series: true,
  }
  const p = await post(fill)
  await post({ ...fill, fingerprint: p.plan.fingerprint })
  expect([a, b, c].map((r) => valueOf(state(), r, qty.id))).toEqual([5, 6, 7])
  const across = { op: 'fill', direction: 'right', rowIds: [a], propertyIds: [qty.id, title.id] }
  const q = await post(across)
  // A number cannot fill a title cell: reported, not written.
  expect(q.plan.issues).toHaveLength(1)
  expect(q.plan.writes).toHaveLength(0)
})

it('needs the cell count confirmed above 1000 cells and caps appended rows', async () => {
  const { w, d, scope, state, title, post } = await setup()
  // 3 rows exist; add 37 more and 25 text properties: 40 rows x 26 columns = 1040 cells.
  for (let i = 0; i < 37; i++)
    await H.rows.POST(req(`databases/${d.id}/rows?${scope}`, 'POST', { title: `n${i}` }), ctx(d.id))
  for (let i = 0; i < 25; i++)
    await H.props.POST(
      req(`databases/${d.id}/properties?${scope}`, 'POST', {
        action: 'add',
        name: `T${i}`,
        type: 'text',
      }),
      ctx(d.id),
    )
  const props = dbm.getStoredDatabase(d.id, w.id).properties
  const ids = props.filter((p) => p.type === 'title' || p.type === 'text').map((p) => p.id)
  expect(ids).toHaveLength(26)
  const text = Array.from({ length: 40 }, (_, r) =>
    ids.map((_, c) => `v${r}x${c}`).join('\t'),
  ).join('\n')
  const input = { op: 'paste', text, rowIds: rowIds(state()), propertyIds: ids }
  const preview = await post(input)
  expect(preview.plan.cellCount).toBe(1040)
  expect(preview.plan.needsConfirm).toBe(true)
  await post({ ...input, fingerprint: preview.plan.fingerprint }, 400)
  const done = await post({
    ...input,
    fingerprint: preview.plan.fingerprint,
    confirmCells: preview.plan.cellCount,
  })
  expect(done.committed).toBe(true)
  expect(valueOf(state(), rowIds(state())[39], ids[25])).toBe('v39x25')
  // More than 200 appended rows is refused at plan time.
  const tall = Array.from({ length: 202 }, (_, i) => `t${i}`).join('\n')
  await post(
    { op: 'paste', text: tall, rowIds: rowIds(state()).slice(-1), propertyIds: [title.id] },
    400,
  )
})

it('refuses a paste that would duplicate a unique value, and writes nothing', async () => {
  const { workspace: w } = await (
    await H.workspaces.POST(req('workspaces', 'POST', { action: 'create', name: 'Unique grid' }))
  ).json()
  const scope = `workspaceId=${w.id}`
  const { database: d } = await (
    await H.root.POST(req(`databases?${scope}`, 'POST', { title: 'Unique' }))
  ).json()
  await H.props.POST(
    req(`databases/${d.id}/properties?${scope}`, 'POST', {
      action: 'add',
      name: 'Code',
      type: 'text',
      config: { unique: true },
    }),
    ctx(d.id),
  )
  for (const t of ['A', 'B', 'C'])
    await H.rows.POST(req(`databases/${d.id}/rows?${scope}`, 'POST', { title: t }), ctx(d.id))
  const state = () => dbm.getStoredDatabase(d.id, w.id)
  const code = state().properties.find((p) => p.name === 'Code')!
  const ids = rowIds(state())
  const post = async (body: unknown, expectStatus = 200) => {
    const res = await H.cells.POST(req(`databases/${d.id}/cells?${scope}`, 'POST', body), ctx(d.id))
    expect(res.status).toBe(expectStatus)
    return res.json()
  }
  // Distinct codes first, so the column is populated through the same preview-and-commit flow.
  const seed = { op: 'paste', text: 'A1\nB1\nC1', rowIds: ids, propertyIds: [code.id] }
  const seedPreview = await post(seed)
  expect(seedPreview.committed).toBe(false)
  expect((await post({ ...seed, fingerprint: seedPreview.plan.fingerprint })).committed).toBe(true)
  expect(valueOf(state(), ids[1], code.id)).toBe('B1')

  // A paste onto the last two rows that repeats the first row's code plans cleanly...
  const clash = { op: 'paste', text: 'A1\nA1', rowIds: ids.slice(1), propertyIds: [code.id] }
  const preview = await post(clash)
  expect(preview.committed).toBe(false)
  expect(preview.plan.issues).toEqual([])
  // ...and the commit is refused on the constraint, naming the row that already holds the value.
  const refused = await post({ ...clash, fingerprint: preview.plan.fingerprint }, 400)
  expect(refused.code ?? refused.detail?.code).toBe('duplicate_value')
  expect(JSON.stringify(refused)).toContain(ids[0])
  // Nothing of the refused plan landed: both cells still hold what they held.
  const after = state()
  expect(valueOf(after, ids[1], code.id)).toBe('B1')
  expect(valueOf(after, ids[2], code.id)).toBe('C1')
  expect(after.rows.filter((r) => r.deletedAt === null)).toHaveLength(3)
})
