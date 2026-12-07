/**
 * `/api/reading/[id]/page/[ordinal]` must refuse a principal that does not hold `reading.read`,
 * and must refuse it before it reads a row.
 *
 * The capability test next door asserts the source text, which proves the requirement is declared.
 * This one runs the route with the real resolver and a spy on the row read, so it proves the
 * refusal happens and that nothing was read to produce it.
 *
 * The narrow principal here is an owner's API key: a key carries only what its scopes translate to
 * (`SCOPE_CAPABILITIES`), and no scope translates to `reading.read`, so this is the principal the
 * route has to refuse. The owner's own session still reaches the row read, which is what keeps the
 * fix from being a lockout.
 */
import { beforeAll, describe, expect, it, vi } from 'vitest'
import { mkdtempSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { makeTestOwner, type TestOwner } from './helpers/principal'

process.env.LEARNING_HUB_DB = join(mkdtempSync(join(tmpdir(), 'lh-reading-page-')), 'm.db')

// Wrapped, not replaced: the suite asserts the call never happens for the refused principal, and
// the owner's request still reaches the real function and its real answer.
//
// The leaf, not the package index (#4814): the route imports `readBookPage` from
// `@learning-hub/db/repos/reading-book`, so an index mock wrapped nothing the route reached and the
// owner's `toHaveBeenCalledTimes(1)` below was the assertion that failed.
vi.mock('@learning-hub/db/repos/reading-book', async (orig) => {
  const actual = (await orig()) as typeof import('@learning-hub/db/repos/reading-book')
  return { ...actual, readBookPage: vi.fn(actual.readBookPage) }
})

const PATH = '/api/reading/7/page/0'

let owner: TestOwner
let book: typeof import('@learning-hub/db/repos/reading-book')

beforeAll(async () => {
  owner = await makeTestOwner()
  book = await import('@learning-hub/db/repos/reading-book')
})

const refusalCode = (body: unknown) => {
  const b = body as { code?: string; error?: string; detail?: { code?: string } }
  return b.code ?? b.detail?.code ?? b.error
}

const readPage = async (req: Request) => {
  const route = await import('../src/server/handlers/reading/page/route')
  return route.GET(req, { params: Promise.resolve({ id: '7', ordinal: '0' }) })
}

describe('reading page bytes: a principal without reading.read', () => {
  it('answers 403 capability_missing and reads no row', async () => {
    const db = await import('@learning-hub/db')
    const workspace = db.createWorkspace({
      name: 'Reader',
      creatorId: owner.actorId,
      creatorEmail: 'owner@example.test',
      creatorLanguage: 'en',
    })
    const key = db.apiKeysRepo.createApiKey({
      workspaceId: workspace.workspaceId,
      principalId: owner.actorId,
      label: 'reader',
      scopes: ['page:read'],
    })
    const spy = book.readBookPage as unknown as ReturnType<typeof vi.fn>
    spy.mockClear()

    const res = await readPage(
      new Request(`http://localhost:3000${PATH}`, { headers: owner.bearer(key.value) }),
    )

    expect(res.status).toBe(403)
    expect(refusalCode(await res.json())).toBe('capability_missing')
    expect(spy).not.toHaveBeenCalled()
  })

  it('still lets the owner session reach the row read', async () => {
    const spy = book.readBookPage as unknown as ReturnType<typeof vi.fn>
    spy.mockClear()

    const res = await readPage(owner.request(PATH))

    expect(spy).toHaveBeenCalledTimes(1)
    // A fresh database has no page row: the owner gets the ordinary 404, not a refusal.
    expect(res.status).toBe(404)
  })
})
