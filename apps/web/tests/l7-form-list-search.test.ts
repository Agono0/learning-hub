/**
 * The forms list as a place you search (FLS-001/FLS-002, spec 14.113) through
 * the list route.
 *
 * The route is where the three promises are kept or broken: an Arabic name
 * typed without diacritics finds the form, a closed form stays in the answer
 * under its state, and the query and the order compose instead of one
 * replacing the other.
 */
import { beforeAll, describe, expect, it } from 'vitest'
import { mkdtempSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { ownerHeaders } from './helpers/principal'

const Req = (u: string | URL, init: RequestInit = {}) =>
  new Request(u, {
    ...init,
    headers: { ...ownerHeaders(), ...(init.headers as Record<string, string> | undefined) },
  })

/** The same request without the owner's headers: a signed-out visitor. */
const Anonymous = (u: string | URL) => new Request(u)

process.env.LEARNING_HUB_DB = join(mkdtempSync(join(tmpdir(), 'lh-list-')), 'list.db')

const url = (p: string) => `http://localhost${p}`

type Handlers = {
  forms: typeof import('@/server/handlers/forms/route')
  workspaces: typeof import('@/server/handlers/workspaces/route')
  db: typeof import('@learning-hub/db')
}

let H: Handlers

beforeAll(async () => {
  H = {
    forms: await import('@/server/handlers/forms/route'),
    workspaces: await import('@/server/handlers/workspaces/route'),
    db: await import('@learning-hub/db'),
  }
})

interface ListBody {
  forms: { id: string; title: string; state: string; pageName: string; responseCount: number }[]
  query: string
  sort: string
  total: number
  shown: number
}

const list = async (params: string): Promise<ListBody> => {
  const res = await H.forms.GET(Req(url(`/api/forms?${params}`)))
  expect(res.status).toBe(200)
  return (await res.json()) as ListBody
}

let databaseId = ''
let arabicId = ''
let feedbackId = ''
let closedId = ''

beforeAll(async () => {
  const created = await (
    await H.workspaces.POST(
      Req(url('/api/workspaces'), {
        method: 'POST',
        headers: { 'content-type': 'application/json' },
        body: JSON.stringify({ action: 'create', name: 'Forms' }),
      }),
    )
  ).json()
  const workspaceId = created.workspace.id as string
  // The page is the database's page, and its title is what "the form on the
  // onboarding page" is found by (FLS-002 rule 2).
  const database = H.db.createStoredDatabase({ workspaceId, title: 'Onboarding' })
  databaseId = database.id

  const make = (title: string) =>
    H.db.createForm({ databaseId, workspaceId, ownerId: 'u-l7', title, settings: {} })
  // Stored with the harakat a careful owner typed; searched without them.
  arabicId = make('اِستِبيان الرِّضا').id
  feedbackId = make('Feedback').id
  closedId = make('أرشيف قديم').id
  H.db.updateForm(closedId, { state: 'closed' })

  // Two real responses and one publish, so the response sort has something to
  // read and the activity clock has a later fact than the creation time.
  const version = H.db.publishFormVersion(feedbackId, 'u-l7')
  for (const key of ['k1', 'k2']) {
    H.db.recordSubmission({
      formId: feedbackId,
      formVersionId: version.id,
      databaseId,
      values: { answer: 'fine' },
      idempotencyKey: key,
    })
  }
})

describe('the list route as a search (FLS-001)', () => {
  it('finds an Arabic name typed without diacritics', async () => {
    const body = await list(`databaseId=${databaseId}&q=${encodeURIComponent('استبيان الرضا')}`)
    expect(body.forms.map((f) => f.id)).toEqual([arabicId])
    expect(body.query).toBe('استبيان الرضا')
  })

  it('finds a form by the name of the page it lives on', async () => {
    const body = await list(`databaseId=${databaseId}&q=onboarding`)
    expect(body.forms).toHaveLength(3)
    expect(body.forms[0].pageName).toBe('Onboarding')
  })

  it('keeps a closed form in the corpus under its state (rule 3)', async () => {
    const body = await list(`databaseId=${databaseId}`)
    const closed = body.forms.find((f) => f.id === closedId)
    expect(closed).toBeTruthy()
    expect(closed?.state).toBe('closed')
    // The state is what the badge reads; the row is not hidden for being closed.
    expect(body.total).toBe(3)
  })

  it('orders by response count and keeps that order inside a search (rule 6)', async () => {
    const byCount = await list(`databaseId=${databaseId}&sort=responses`)
    expect(byCount.forms[0].id).toBe(feedbackId)
    expect(byCount.forms[0].responseCount).toBe(2)
    expect(byCount.sort).toBe('responses')

    // Searching inside an order keeps the order rather than resetting it.
    const composed = await list(
      `databaseId=${databaseId}&sort=responses&q=${encodeURIComponent('onboarding')}`,
    )
    expect(composed.forms.map((f) => f.id)).toEqual(byCount.forms.map((f) => f.id))
  })

  it('names the query when nothing matches, and still reports the corpus', async () => {
    const body = await list(`databaseId=${databaseId}&q=zzz-nothing`)
    expect(body.forms).toEqual([])
    expect(body.shown).toBe(0)
    expect(body.total).toBe(3)
    expect(body.query).toBe('zzz-nothing')
  })

  it('reads as the default order for a sort it does not know', async () => {
    const body = await list(`databaseId=${databaseId}&sort=relevance`)
    expect(body.sort).toBe('activity')
    expect(body.forms).toHaveLength(3)
  })

  it('refuses a signed-out visitor, because the list is a member surface', async () => {
    const res = await H.forms.GET(Anonymous(url(`/api/forms?databaseId=${databaseId}`)))
    expect(res.status).toBe(401)
  })
})
