/**
 * The glossary over HTTP (spec 18.57, TXM-001 to TXM-008): the guards, adding a term with its
 * anchor, a second add returning the first one with its definition kept, editing one term, the
 * filters and their counts, linking both ways, and deleting dropping the links that pointed at it.
 */
import { ownerActorId, ownerHeaders, seatOwnerIn } from './helpers/principal'
import { mkdtempSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { beforeAll, expect, it } from 'vitest'

process.env.LEARNING_HUB_DB = join(mkdtempSync(join(tmpdir(), 'terms-api-')), 'db.sqlite')

let H: {
  workspaces: typeof import('@/server/handlers/workspaces/route')
  terms: typeof import('@/server/handlers/terms/route')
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
const anonymous = (path: string, method = 'GET', body?: unknown) =>
  new Request(`http://localhost/api/${path}`, {
    method,
    headers: body === undefined ? {} : { 'content-type': 'application/json' },
    body: body === undefined ? undefined : JSON.stringify(body),
  })

beforeAll(async () => {
  H = {
    workspaces: await import('@/server/handlers/workspaces/route'),
    terms: await import('@/server/handlers/terms/route'),
  }
})

async function workspace(name = 'Glossary') {
  const created = await (
    await H.workspaces.POST(req('workspaces', 'POST', { action: 'create', name }))
  ).json()
  const id = created.workspace.id as string
  await seatOwnerIn(id)
  return `workspaceId=${id}`
}

const post = (scope: string, body: unknown) => H.terms.POST(req(`terms?${scope}`, 'POST', body))

it('refuses an anonymous caller', async () => {
  const scope = await workspace()
  expect((await H.terms.GET(anonymous(`terms?${scope}`))).status).toBe(401)
  expect((await post(scope, { action: 'add', term: 'Alpha' })).status).toBe(201)
})

it('answers 400 without a workspace id', async () => {
  expect((await H.terms.GET(req('terms'))).status).toBe(400)
})

it('adds a term with its anchor and definition', async () => {
  const scope = await workspace()
  const res = await post(scope, {
    action: 'add',
    term: 'Photosynthesis',
    definition: 'A plant turning light into sugar.',
    documentId: 'doc-1',
    anchor: { start: 4, end: 18, quote: 'Photosynthesis' },
  })
  expect(res.status).toBe(201)
  const body = await res.json()
  expect(body.added).toBe(true)
  expect(body.term.anchor).toEqual({ start: 4, end: 18, quote: 'Photosynthesis' })
  expect(body.term.definition).toBe('A plant turning light into sugar.')
})

it('returns the term already there on a second add, keeping its definition', async () => {
  const scope = await workspace()
  await post(scope, {
    action: 'add',
    term: 'Mitosis',
    definition: 'Cell division.',
    documentId: 'd',
  })
  const again = await post(scope, {
    action: 'add',
    term: 'mitosis',
    definition: 'Something else.',
    documentId: 'd',
  })
  expect(again.status).toBe(200)
  const body = await again.json()
  expect(body.added).toBe(false)
  expect(body.term.definition).toBe('Cell division.')
})

it('edits one term and leaves the rest alone', async () => {
  const scope = await workspace()
  const a = await (await post(scope, { action: 'add', term: 'Alpha', documentId: 'd' })).json()
  const b = await (await post(scope, { action: 'add', term: 'Beta', documentId: 'd' })).json()
  const edited = await post(scope, {
    action: 'edit',
    id: a.term.id,
    definition: 'The first letter.',
  })
  expect(edited.status).toBe(200)
  expect((await edited.json()).term.definition).toBe('The first letter.')

  const listed = await (await H.terms.GET(req(`terms?${scope}`))).json()
  const beta = listed.terms.find((term: { id: string }) => term.id === b.term.id)
  expect(beta.definition).toBe('')
})

it('filters by document and course and counts what is left', async () => {
  const scope = await workspace()
  await post(scope, { action: 'add', term: 'Enzyme', documentId: 'd1', courseId: 'c1' })
  await post(scope, { action: 'add', term: 'Catalyst', documentId: 'd1', courseId: 'c2' })
  await post(scope, { action: 'add', term: 'Solvent', documentId: 'd2' })

  const byCourse = await (await H.terms.GET(req(`terms?${scope}&courseId=c1`))).json()
  expect(byCourse.terms.map((term: { term: string }) => term.term)).toEqual(['Enzyme'])
  expect(byCourse.filtered).toBe(true)

  const byDocument = await (await H.terms.GET(req(`terms?${scope}&documentId=d1`))).json()
  expect(byDocument.terms).toHaveLength(2)
  expect(byDocument.counts.byDocument).toEqual({ d1: 2 })

  const none = await (await H.terms.GET(req(`terms?${scope}&text=nothing-matches`))).json()
  expect(none.terms).toEqual([])
  expect(none.filtered).toBe(true)
})

it('links two terms both ways, refuses a self link, and drops the link on delete', async () => {
  const scope = await workspace()
  const a = await (await post(scope, { action: 'add', term: 'Gamma', documentId: 'd' })).json()
  const b = await (await post(scope, { action: 'add', term: 'Delta', documentId: 'd' })).json()

  const linked = await post(scope, { action: 'link', aId: a.term.id, bId: b.term.id })
  expect(linked.status).toBe(200)
  expect((await linked.json()).a.links).toEqual([b.term.id])

  const self = await post(scope, { action: 'link', aId: a.term.id, bId: a.term.id })
  expect(self.status).toBe(422)
  expect((await self.json()).code).toBe('terms.link.self')

  expect((await post(scope, { action: 'delete', id: b.term.id })).status).toBe(200)
  const listed = await (await H.terms.GET(req(`terms?${scope}`))).json()
  expect(listed.terms).toHaveLength(1)
  expect(listed.terms[0].links).toEqual([])
})

it('keeps one workspace away from another workspace terms', async () => {
  const mine = await workspace('Mine')
  const other = await workspace('Other')
  await post(mine, { action: 'add', term: 'Private', documentId: 'd' })
  const listed = await (await H.terms.GET(req(`terms?${other}`))).json()
  expect(listed.terms).toEqual([])
})
