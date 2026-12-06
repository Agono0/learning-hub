/**
 * Every id-addressed route in the forms family answers for the form's own workspace (#5094).
 *
 * A form row carries the workspace it belongs to and the account that owns it, but every route in
 * this family loaded it by id alone: the `workspaceId` a request named was parsed and dropped, and
 * the caller's seat in the row's own workspace was never asked for. A key minted for one workspace
 * could read and change a form in another, because the pin `requirePrincipal` puts on a key was
 * never handed to a seat check.
 *
 * These are the five observations from the PR that made the change, lifted into committed tests and
 * driven in-process against a temp database with the real handlers:
 *
 *  - the owner creates a form in workspace B, and the row carries workspace B;
 *  - the owner reads it naming its own workspace, 200, so the guard is not a blanket refusal;
 *  - the owner reads it naming another workspace, 404, the same answer an unknown id gets;
 *  - a key minted into workspace A and naming no workspace reads it, 404, and the body carries no form;
 *  - the same key reads a form in its own workspace, 200.
 *
 * The last pair is the fix: the guard hands the row's own workspace to `requireWorkspaceMember`, and
 * the pin is what refuses the row in B.
 */
import { beforeAll, describe, expect, it } from 'vitest'
import { mkdtempSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { eq } from 'drizzle-orm'
import { ownerActorId, ownerHeaders } from './helpers/principal'

process.env.LEARNING_HUB_DB = join(mkdtempSync(join(tmpdir(), 'lh-forms-scope-')), 'forms.db')

type Db = typeof import('@learning-hub/db')
type FormRoute = typeof import('@/server/handlers/forms/[id]/route')
type FormsRoute = typeof import('@/server/handlers/forms/route')

let db: Db
let formRoute: FormRoute
let formsRoute: FormsRoute

let seq = 0
let wsA = ''
let wsB = ''
let formA = ''
let formB = ''
let keyA = ''

const req = (path: string, init: RequestInit = {}) =>
  new Request(`http://localhost${path}`, {
    ...init,
    headers: { ...ownerHeaders(), ...((init.headers as Record<string, string>) ?? {}) },
  })

/**
 * A workspace the session's own actor holds a seat in. Creation is limited per creator, so each
 * workspace names its own and the founder row is then linked to the session's actor.
 */
function makeWorkspace(): string {
  seq += 1
  const created = db.createWorkspace({
    name: `Scope ${seq}`,
    slug: `scope-${seq}-${Math.random().toString(36).slice(2, 8)}`,
    creatorId: `u-scope-${seq}`,
    creatorEmail: `owner-${seq}@scope.test`,
    creatorLanguage: 'en',
  })
  const founder = db
    .getDb()
    .select()
    .from(db.workspaceMembers)
    .all()
    .find((m) => m.workspaceId === created.workspaceId)!
  db.getDb()
    .update(db.workspaceMembers)
    .set({ actorId: ownerActorId() })
    .where(eq(db.workspaceMembers.id, founder.id))
    .run()
  return created.workspaceId
}

async function createForm(workspaceId: string): Promise<string> {
  const res = await formsRoute.POST(
    req('/api/forms', {
      method: 'POST',
      headers: { 'content-type': 'application/json' },
      body: JSON.stringify({
        databaseId: 'db-scope-1',
        workspaceId,
        ownerId: ownerActorId(),
        title: 'Scoped form',
      }),
    }),
  )
  expect(res.status).toBe(201)
  const body = await res.json()
  expect(body.workspaceId).toBe(workspaceId)
  return body.id as string
}

const read = (id: string, headers: Record<string, string> = {}, workspaceId?: string) =>
  formRoute.GET(
    req(`/api/forms/${id}${workspaceId ? `?workspaceId=${workspaceId}` : ''}`, { headers }),
  )

/**
 * A request carrying the key and NOT the owner's session cookie. The cookie would win the
 * authentication and the key's pin would never be read, which is the thing under test.
 */
const readWithKey = (id: string, key: string, workspaceId?: string) =>
  formRoute.GET(
    new Request(
      `http://localhost/api/forms/${id}${workspaceId ? `?workspaceId=${workspaceId}` : ''}`,
      {
        headers: {
          authorization: `Bearer ${key}`,
          host: 'localhost',
          'sec-fetch-site': 'same-origin',
        },
      },
    ),
  )

beforeAll(async () => {
  db = await import('@learning-hub/db')
  formRoute = await import('@/server/handlers/forms/[id]/route')
  formsRoute = await import('@/server/handlers/forms/route')
  wsA = makeWorkspace()
  wsB = makeWorkspace()
  formA = await createForm(wsA)
  formB = await createForm(wsB)
  keyA = db.apiKeysRepo.createApiKey({
    workspaceId: wsA,
    principalId: ownerActorId(),
    label: 'scoped to A',
    scopes: ['deck:read'],
  }).value
})

describe('a form is answered in the workspace it belongs to (#5094)', () => {
  it('reads the form when the request names its own workspace', async () => {
    const res = await read(formB, {}, wsB)
    expect(res.status).toBe(200)
    expect((await res.json()).form.id).toBe(formB)
  })

  it('answers not found when the request names another workspace', async () => {
    const res = await read(formB, {}, wsA)
    expect(res.status).toBe(404)
  })

  it('refuses a key minted into another workspace, and says nothing about the form', async () => {
    const res = await readWithKey(formB, keyA)
    expect(res.status).toBe(404)
    const body = await res.json()
    expect(body.form).toBeUndefined()
  })

  it('lets that key read a form in its own workspace, so the pin is the check', async () => {
    const res = await readWithKey(formA, keyA)
    expect(res.status).toBe(200)
    expect((await res.json()).form.id).toBe(formA)
  })
})
