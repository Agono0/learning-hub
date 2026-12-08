/**
 * A single-cell edit runs the row policy gate (DBS-464, DBS-465).
 *
 * The grid and the row panel write one cell at a time through PATCH
 * /api/databases/[id]/rows/[rowId]. That path used to write the value straight through: a value
 * that duplicated a unique property, or a cleared cell a property requires, went in and the
 * database was left with a duplicate identity or an incomplete row that only the grid's marker
 * noticed. The gate row creation already ran now runs here too, inside the same transaction, so
 * the refusal names the property or the row that already holds the value.
 */
import { mkdtempSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { beforeAll, describe, expect, it } from 'vitest'
import { ownerHeaders } from './helpers/principal'

process.env.LEARNING_HUB_DB = join(mkdtempSync(join(tmpdir(), 'db-cell-policy-')), 'db.sqlite')

let H: {
  root: typeof import('@/server/handlers/databases/route')
  properties: typeof import('@/server/handlers/databases/[id]/properties/route')
  rows: typeof import('@/server/handlers/databases/[id]/rows/route')
  row: typeof import('@/server/handlers/databases/[id]/rows/[rowId]/route')
  workspaces: typeof import('@/server/handlers/workspaces/route')
}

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
    properties: await import('@/server/handlers/databases/[id]/properties/route'),
    rows: await import('@/server/handlers/databases/[id]/rows/route'),
    row: await import('@/server/handlers/databases/[id]/rows/[rowId]/route'),
    workspaces: await import('@/server/handlers/workspaces/route'),
  }
})

describe('a single-cell edit', () => {
  it('is refused when it duplicates a unique property or empties a required one, and saved otherwise', async () => {
    const { workspace: w } = await (
      await H.workspaces.POST(req('workspaces', 'POST', { action: 'create', name: 'Cell policy' }))
    ).json()
    const scope = `workspaceId=${w.id}`
    const created = await H.root.POST(req(`databases?${scope}`, 'POST', { title: 'Codes' }))
    expect(created.status).toBe(201)
    const { database: d } = await created.json()

    const addProperty = async (name: string, config: Record<string, unknown>) => {
      const res = await H.properties.POST(
        req(`databases/${d.id}/properties?${scope}`, 'POST', { action: 'add', name, type: 'text', config }),
        ctx(d.id),
      )
      expect(res.status).toBe(200)
      const body = await res.json()
      return body.database.properties.find((p: { name: string }) => p.name === name).id as string
    }
    const code = await addProperty('Code', { unique: true })
    const owner = await addProperty('Owner', { required: true })

    const addRow = async (title: string, values: Record<string, unknown>) => {
      const res = await H.rows.POST(
        req(`databases/${d.id}/rows?${scope}`, 'POST', { title, values }),
        ctx(d.id),
      )
      expect(res.status).toBe(201)
      return (await res.json()).row.id as string
    }
    const first = await addRow('First', { [code]: 'ABC', [owner]: 'Layla' })
    const second = await addRow('Second', { [code]: 'DEF', [owner]: 'Omar' })

    const edit = async (rowId: string, propertyId: string, value: unknown) =>
      H.row.PATCH(
        req(`databases/${d.id}/rows/${rowId}?${scope}`, 'PATCH', {
          action: 'cell',
          propertyId,
          value,
        }),
        { params: Promise.resolve({ id: d.id, rowId }) },
      )

    // `databaseAction` answers a DatabaseError with 400 and its code, which is how every other
    // rule refusal from this surface already arrives.
    const duplicate = await edit(second, code, 'ABC')
    expect(duplicate.status).toBe(400)
    expect(await duplicate.json()).toMatchObject({
      error: expect.stringContaining(first),
      detail: { code: 'duplicate_value' },
    })

    const emptied = await edit(first, owner, null)
    expect(emptied.status).toBe(400)
    expect(await emptied.json()).toMatchObject({
      error: expect.stringContaining('Owner'),
      detail: { code: 'required_missing' },
    })

    const plain = await edit(first, code, 'XYZ')
    expect(plain.status).toBe(200)
    expect((await plain.json()).row.values[code]).toBe('XYZ')
  })
})
