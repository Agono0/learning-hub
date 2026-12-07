/**
 * A deck's history names only the members of the workspace the caller acts in.
 *
 * A deck belongs to no workspace, so the route counted every active member row in the install and
 * resolved names from that same set. Two things followed: a key minted for one workspace was
 * answered with the display names of people in another one, and a workspace of a single member was
 * shown names because some other workspace had more than one.
 *
 * Real handlers, a real key, a real session, no stubs. The deck is shared, so the line in it was
 * written by a person who is a member of the other workspace only.
 *
 * The first case changed with #2421: a deck carries a workspace now, so a key pinned to another
 * workspace is refused before the roster question arises. The roster scoping is still the control
 * for who is named inside a workspace, which is what the second case holds.
 */
import { mkdtempSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { beforeAll, describe, expect, it } from 'vitest'
import { getDb, workspaceMembers } from '@learning-hub/db'
import { makeTestOwner, type TestOwner } from './helpers/principal'

process.env.LEARNING_HUB_DB = join(mkdtempSync(join(tmpdir(), 'lh-deck-scope-')), 'd.db')

type HistoryHandler = {
  GET: (req: Request, ctx: { params: Promise<{ id: string }> }) => Promise<Response>
}
type HistoryBody = { showActor: boolean; lines: { actor: string | null }[] }

const BEA_ACTOR = 'actor-bea-000000000000000001'

let history: HistoryHandler
let owner: TestOwner
let wsA: string
let wsB: string
let keyA: string
let deckId: number

/** A key request: the bearer is the credential, and the path names no workspace at all. */
const asKey = (key: string, path: string): Request =>
  new Request(`http://localhost:3000${path}`, { headers: owner.bearer(key) })

async function read(req: Request): Promise<{ status: number; body: HistoryBody }> {
  const res = await history.GET(req, { params: Promise.resolve({ id: String(deckId) }) })
  return { status: res.status, body: (await res.json()) as HistoryBody }
}

beforeAll(async () => {
  history = await import('../src/server/handlers/decks/[id]/history/route')
  owner = await makeTestOwner()
  const db = await import('@learning-hub/db')
  const make = (name: string) =>
    db.createWorkspace({
      name,
      creatorId: owner.actorId,
      creatorEmail: 'owner@example.test',
      creatorLanguage: 'en',
    }).workspaceId
  wsA = make('Solo')
  wsB = make('Team')
  // A second person in B only, so A stays a workspace of one member. The owner holds a seat in
  // both, which is what makes the owner's own answer the same before and after this change.
  getDb()
    .insert(workspaceMembers)
    .values({
      id: 'member-bea',
      workspaceId: wsB,
      actorId: BEA_ACTOR,
      email: 'bea@example.test',
      displayName: 'Bea Example',
      role: 'member',
      state: 'active',
    })
    .run()
  deckId = db.findOrCreateDeck({ workspaceId: null }, 'Shared Deck').id
  db.recordDeckChange({
    deckId,
    kind: 'import',
    facts: { count: 12, source: 'bea.apkg' },
    actorId: BEA_ACTOR,
  })
  keyA = db.apiKeysRepo.createApiKey({
    workspaceId: wsA,
    principalId: owner.actorId,
    label: 'pinned to A',
    scopes: ['deck:read'],
  }).value
})

describe('the roster a deck history may name', () => {
  it('refuses a key pinned to another workspace rather than naming nobody in it', async () => {
    // This test used to expect 200 with the actors redacted, because "a deck belongs to no
    // workspace" and the roster scoping was the only thing between two workspaces. #2421 removed
    // that premise: the deck carries a workspace, so a key pinned elsewhere is refused outright.
    const res = await history.GET(asKey(keyA, `/api/decks/${deckId}/history`), {
      params: Promise.resolve({ id: String(deckId) }),
    })
    expect(res.status).toBe(403)
    expect(((await res.json()) as { code?: string }).code).toBe('deck_not_in_workspace')
  })

  it('still names the actor for the owner session, who holds a seat in every workspace', async () => {
    const { status, body } = await read(owner.request(`/api/decks/${deckId}/history`))
    expect(status).toBe(200)
    expect(body.showActor).toBe(true)
    expect(body.lines.map((line) => line.actor)).toEqual(['Bea Example'])
  })
})
