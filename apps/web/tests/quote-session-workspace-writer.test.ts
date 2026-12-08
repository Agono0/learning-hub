/**
 * #8327: `quotes.workspace_id` and `study_sessions.workspace_id` were declared, nullable and written
 * by nothing, so every row in both tables was NULL and a filter on either column would have hidden
 * the caller's own rows. The writer is the fix, and this file holds both halves of it through the
 * routes, which is where the scope has to come from.
 *
 * The order of the two suites is the control, not a convenience. The install's own case runs first,
 * while the owner holds no seat at all, so `writeScope` answers null for a reason this file can name
 * rather than because a workspace happened to be missing. Then one workspace is created, the owner
 * holds exactly one seat, and the same two writes carry it.
 *
 * A writer that stamped one fixed value would pass the second suite and fail the first, and a writer
 * that wrote nothing would fail both, so neither half proves anything alone.
 */
import { beforeAll, describe, expect, it } from 'vitest'
import { mkdtempSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { listQuotes } from '@learning-hub/db/repos/quotes'
import * as studySessionsRepo from '@learning-hub/db/repos/study-sessions'
import { createWorkspace } from '@learning-hub/db/repos/workspace-admin'
import { makeTestOwner, ownerHeaders, type TestOwner } from './helpers/principal'

process.env.LEARNING_HUB_DB = join(mkdtempSync(join(tmpdir(), 'lh-scope-writers-')), 'w.db')

type Quotes = typeof import('../src/server/handlers/quotes/route')
type Sessions = typeof import('../src/server/handlers/study-sessions/route')
let quotes: Quotes
let sessions: Sessions
let owner: TestOwner

const post = (url: string, body: unknown) =>
  new Request(url, {
    method: 'POST',
    headers: { ...ownerHeaders(), 'content-type': 'application/json' },
    body: JSON.stringify(body),
  })

const addQuote = (text: string) =>
  quotes.POST(post('http://localhost/api/quotes', { text, author: 'Scope Writer' }))

const startSession = () => sessions.POST(post('http://localhost/api/study-sessions', {}))

beforeAll(async () => {
  owner = await makeTestOwner()
  quotes = await import('../src/server/handlers/quotes/route')
  sessions = await import('../src/server/handlers/study-sessions/route')
})

describe('#8327 a caller with no workspace writes null, the install its own', () => {
  it('files a quote with no workspace', async () => {
    const res = await addQuote('A quote from the install itself')
    expect(res.status).toBe(201)
    const { quote } = (await res.json()) as { quote: { id: number; workspaceId: string | null } }
    expect(quote.workspaceId).toBeNull()
    // The control for the value: the row is still the library's, so null is a spelling and not a row
    // a read has lost.
    expect(listQuotes({}).quotes.some((q) => q.id === quote.id)).toBe(true)
  })

  it('starts a session with no workspace', async () => {
    const res = await startSession()
    expect(res.status).toBe(201)
    const { session } = (await res.json()) as {
      session: { id: string; workspaceId: string | null }
    }
    expect(session.workspaceId).toBeNull()
    expect(studySessionsRepo.getSession(session.id)?.workspaceId ?? null).toBeNull()
  })
})

describe('#8327 a caller holding one workspace writes that workspace', () => {
  it('files both writes into the seat the caller holds', async () => {
    const workspaceId = createWorkspace({
      name: 'Scoped library',
      slug: `scoped-library-${process.pid}`,
      creatorId: owner.actorId,
      creatorEmail: 'owner@example.test',
      creatorLanguage: 'en',
    }).workspaceId

    const quoteRes = await addQuote('A quote filed in a workspace')
    expect(quoteRes.status).toBe(201)
    const { quote } = (await quoteRes.json()) as {
      quote: { id: number; workspaceId: string | null }
    }
    expect(quote.workspaceId).toBe(workspaceId)

    const sessionRes = await startSession()
    expect(sessionRes.status).toBe(201)
    const { session } = (await sessionRes.json()) as {
      session: { id: string; workspaceId: string | null }
    }
    expect(session.workspaceId).toBe(workspaceId)
  })
})
