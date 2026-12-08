/**
 * A form id is answered inside the workspace the caller acts in.
 *
 * `getForm(id)` filters on id alone, so every `:id` route in this family loaded the row without
 * reference to a workspace: the `workspaceId` a request carried was parsed and dropped, and the
 * caller's seat in the row's own workspace was never asked for. A key minted for workspace A could
 * therefore read a form in workspace B by naming its id. The routes now go through `formInScope` /
 * `formScopeFor` (`handlers/forms/guard.ts`), which loads the row in the workspace the request
 * names when it names one and then requires a seat in the row's own workspace.
 *
 * The pair below is the whole point: one caller, one handler, refused for the form in the other
 * workspace and answered for the form in its own. A guard that refused every id would pass the
 * first case and fail the second.
 */
import { mkdtempSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { beforeAll, describe, expect, it } from 'vitest'
import { makeTestOwner, type TestOwner } from './helpers/principal'
import { mintRestrictedKey } from './helpers/restricted-principal'

process.env.LEARNING_HUB_DB = join(mkdtempSync(join(tmpdir(), 'lh-form-scope-')), 'scope.db')

let owner: TestOwner
let wsA: string
let wsB: string
let formA: string
let formB: string
let keyA: Record<string, string>

let FORM: typeof import('@/server/handlers/forms/[id]/route')
let FORMS: typeof import('@/server/handlers/forms/route')

/** A read of one form by id, as the key pinned to workspace A. */
const read = (id: string, query = ''): Request =>
  new Request(`http://localhost:3000/api/forms/${id}${query}`, { headers: keyA })

const idOf = async (res: Response): Promise<string> => ((await res.json()) as { id: string }).id

beforeAll(async () => {
  const db = await import('@learning-hub/db')
  FORM = await import('@/server/handlers/forms/[id]/route')
  FORMS = await import('@/server/handlers/forms/route')
  owner = await makeTestOwner()
  const make = (name: string) =>
    db.createWorkspace({
      name,
      creatorId: owner.actorId,
      creatorEmail: 'owner@example.test',
      creatorLanguage: 'en',
    }).workspaceId
  wsA = make('Scope A')
  wsB = make('Scope B')
  const create = (workspaceId: string, title: string) =>
    FORMS.POST(
      owner.request('/api/forms', {
        method: 'POST',
        json: { databaseId: 'db-scope', workspaceId, ownerId: owner.actorId, title },
      }),
    )
  const created = await create(wsA, 'Form in A')
  expect(created.status).toBe(201)
  formA = await idOf(created)
  const other = await create(wsB, 'Form in B')
  expect(other.status).toBe(201)
  formB = await idOf(other)
  // A key pinned to A: `requireWorkspaceMember` refuses it in any other workspace, so the refusal
  // below is the pin and the seat check answering, not the caller being anonymous.
  keyA = mintRestrictedKey(owner, { workspaceId: wsA, scopes: ['form:read'] }).headers
})

describe('a caller in workspace A reading a form by id', () => {
  it('is refused the form in workspace B, as a form that does not exist', async () => {
    const unknown = await FORM.GET(read('no-such-form'))
    expect(unknown.status).toBe(404)
    const res = await FORM.GET(read(formB))
    expect(res.status).toBe(404)
    // The same answer an unknown id gets (FRS-001 rule 9), so a refusal never confirms a form.
    expect(await res.json()).toEqual(await unknown.json())
  })

  it('is refused the form in workspace B when it names B in the query', async () => {
    const res = await FORM.GET(read(formB, `?workspaceId=${wsB}`))
    expect(res.status).toBe(404)
  })

  it('is answered for the form in its own workspace', async () => {
    const res = await FORM.GET(read(formA))
    expect(res.status).toBe(200)
    const body = (await res.json()) as { form: { id: string; workspaceId: string } }
    expect(body.form.id).toBe(formA)
    expect(body.form.workspaceId).toBe(wsA)
  })

  it('is answered for its own form when it names its own workspace', async () => {
    const res = await FORM.GET(read(formA, `?workspaceId=${wsA}`))
    expect(res.status).toBe(200)
  })
})
