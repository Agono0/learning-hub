/**
 * GET /api/designs reports the print set exports will judge (MKT-600 rules 2 to 7).
 *
 * Three things this file holds the route to, each of which a person can see on the design
 * screen:
 *  - before a design is applied, the neutral set is reported and the note says so, so the
 *    screen never shows a theme's set it does not have;
 *  - once a design is applied, the six roles are the ones its own document stores, with
 *    the version they were computed at;
 *  - the route reports the stored values as stored. It does not re-derive them, because a
 *    set derived here would be darkened until it cleared the print minimum and the export
 *    check could never fail on a theme whose set is wrong.
 */
import { mkdtempSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { describe, expect, it } from 'vitest'
import { ownerHeaders } from './helpers/principal'

process.env.LEARNING_HUB_DB = join(mkdtempSync(join(tmpdir(), 'designs-print-api-')), 'db.sqlite')

const URL_BASE = 'http://localhost/api/designs'

function getRequest(): Request {
  return new Request(URL_BASE, { headers: ownerHeaders() })
}

function postRequest(body: unknown): Request {
  return new Request(URL_BASE, {
    method: 'POST',
    headers: { ...ownerHeaders(), 'content-type': 'application/json' },
    body: JSON.stringify(body),
  })
}

/** A real document with its own id, so the only thing under test is what the route reports. */
async function freshDoc(id: string, name: string) {
  const { BUILTIN_DESIGNS } = await import('@learning-hub/core/design-systems')
  return { ...BUILTIN_DESIGNS[1], id, name }
}

describe('/api/designs print set', () => {
  it('reports the neutral set, and says so, before any design is applied', async () => {
    const api = await import('@/server/handlers/designs/route')
    const { NEUTRAL_PRINT_SET, PRINT_INHERIT_NOTE } =
      await import('@learning-hub/core/design-tokens/print')
    const body = await (await api.GET(getRequest())).json()
    expect(body.print.designId).toBe(null)
    expect(body.print.inherited).toBe(true)
    expect(body.print.note).toBe(PRINT_INHERIT_NOTE)
    expect(body.print.print).toEqual(NEUTRAL_PRINT_SET)
  })

  it("reports the applied design's own six roles and their version", async () => {
    const api = await import('@/server/handlers/designs/route')
    const { PRINT_ROLES } = await import('@learning-hub/core/design-tokens/print')
    const created = await api.POST(
      postRequest({
        action: 'create',
        doc: await freshDoc('print-api-own', 'Print API own'),
        activate: true,
      }),
    )
    expect(created.status).toBe(201)
    const createdBody = await created.json()
    expect(Object.keys(createdBody.design.print).sort()).toEqual([...PRINT_ROLES].sort())

    const body = await (await api.GET(getRequest())).json()
    expect(body.print.designName).toBe('Print API own')
    expect(body.print.inherited).toBe(false)
    expect(body.print.note).toBe(null)
    expect(body.print.printVersion).toBe(1)
    expect(body.print.print).toEqual(createdBody.design.print)
  })

  it('reports a stored set as stored, without deriving it again', async () => {
    const api = await import('@/server/handlers/designs/route')
    const { getDb, designs } = await import('@learning-hub/db')
    const { eq } = await import('drizzle-orm')
    const { NEUTRAL_PRINT_SET } = await import('@learning-hub/core/design-tokens/print')

    const created = await api.POST(
      postRequest({
        action: 'create',
        doc: await freshDoc('print-api-bad', 'Print API bad'),
        activate: true,
      }),
    )
    expect(created.status).toBe(201)
    const stored = (await created.json()).design

    // A set a theme author could have written and a derivation would never produce:
    // grey text on white paper, well under the print minimum.
    const wrong = { ...NEUTRAL_PRINT_SET, 'print.text': '#cccccc', 'print.muted': '#dddddd' }
    getDb()
      .update(designs)
      .set({ doc: { ...stored, print: wrong } })
      .where(eq(designs.designId, 'print-api-bad'))
      .run()

    const body = await (await api.GET(getRequest())).json()
    expect(body.print.inherited).toBe(false)
    expect(body.print.print['print.text']).toBe('#cccccc')
    expect(body.print.print['print.muted']).toBe('#dddddd')
  })
})
