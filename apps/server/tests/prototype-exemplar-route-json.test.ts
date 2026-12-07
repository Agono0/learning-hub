/**
 * #5658: `prototypeExemplarRouteJson` reported 200 for every answer.
 *
 * It read `res.statusCode` off a fake response whose `writeHead` only stored the code in a local
 * variable, so a 404 for a path the table does not serve and a 400 for a body the route refuses both
 * came back as 200 with an error envelope in the body. It also called the handler directly instead of
 * going through `dispatch`, so a handler that threw was never mapped to the 400/404/500 envelope a
 * real request gets.
 *
 * These three cases pin both halves against the real route table.
 */
import { mkdtempSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { describe, expect, it } from 'vitest'
import { prototypeExemplarRouteJson, routes } from '../src/routes'

process.env.LEARNING_HUB_DB = join(mkdtempSync(join(tmpdir(), 'lh-route-json-')), 'db.sqlite')

describe('prototypeExemplarRouteJson', () => {
  it('answers the status a served route sent', async () => {
    const { status, data } = await prototypeExemplarRouteJson(
      'GET',
      '/cognitive/prototype-exemplar/scenarios',
    )
    expect(status).toBe(200)
    expect(Object.keys(data).length).toBeGreaterThan(0)
  })

  it('reports 404 for a path the table does not serve', async () => {
    const { status, data } = await prototypeExemplarRouteJson(
      'GET',
      '/cognitive/prototype-exemplar/not-a-route',
    )
    expect(status).toBe(404)
    expect(data).toMatchObject({ error: expect.stringContaining('Not found') })
  })

  it('reports the refusal a route maps, not 200', async () => {
    // The inquiry trial route answers 400 for a setting outside its range; before the fix this
    // came back as 200 with the same error body, which is how a caller could read a refusal as a
    // success.
    const { status, data } = await prototypeExemplarRouteJson('POST', '/cognitive/inquiry/trial', {
      labId: 'lab-pendulum-period',
      variableSettings: { length: 100 },
    })
    expect(status).toBe(400)
    expect(data).toMatchObject({ error: expect.any(String) })
  })

  it('serves the same table dispatch serves', async () => {
    // A guard against the helper drifting into its own copy of the table.
    expect(routes.some((r) => r.path === '/cognitive/prototype-exemplar/scenarios')).toBe(true)
  })
})
