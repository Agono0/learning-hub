/**
 * A member seat reaches the workspace surfaces that scope their own reads, and is refused the admin
 * ones (#6794). Decks and notes read through `writeScope`, so a member's rows are the workspace's
 * rows; the routes that read install-wide rows are deliberately not in this change.
 *
 * Two workspaces, because a scope that is not applied looks exactly like a scope that is: the deck
 * list and the note detail below would both pass with one workspace and a read that ignores it.
 */
import { mkdtempSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { beforeAll, describe, expect, it } from 'vitest'
import { addPageWorkspaceMember, issueMemberSession } from '@learning-hub/db'
import { ownerHeaders } from './helpers/principal'

process.env.LEARNING_HUB_DB = join(mkdtempSync(join(tmpdir(), 'lh-member-seat-')), 'db.sqlite')

let W = ''
let token = ''
let W2 = ''
let token2 = ''
let ownDeck = 0
let otherDeck = 0
let ownNote = 0
let otherNote = 0
let H: {
  workspaces: typeof import('@/server/handlers/workspaces/route')
  decks: typeof import('@/server/handlers/decks/route')
  notes: typeof import('@/server/handlers/notes/route')
  noteDetail: typeof import('@/server/handlers/notes/[id]/route')
  adminMembers: typeof import('@/server/handlers/admin/members/route')
}

const session = (who: 'member' | 'member2') => ({
  cookie: `lh_session=${encodeURIComponent(who === 'member' ? token : token2)}`,
  host: 'localhost',
  'sec-fetch-site': 'same-origin',
})

const get = (path: string, who: 'owner' | 'member' | 'member2') =>
  new Request(`http://localhost/api/${path}`, {
    method: 'GET',
    headers: who === 'owner' ? ownerHeaders() : session(who),
  })

const post = (path: string, who: 'member' | 'member2', body: unknown) =>
  new Request(`http://localhost/api/${path}`, {
    method: 'POST',
    headers: { 'content-type': 'application/json', ...session(who) },
    body: JSON.stringify(body),
  })

const detail = (id: number, who: 'member' | 'member2') =>
  H.noteDetail.GET(get(`notes/${id}`, who), { params: Promise.resolve({ id: String(id) }) })

const createWorkspace = async (name: string): Promise<string> => {
  const res = await H.workspaces.POST(
    new Request('http://localhost/api/workspaces', {
      method: 'POST',
      headers: { 'content-type': 'application/json', ...ownerHeaders() },
      body: JSON.stringify({ action: 'create', name }),
    }),
  )
  return (await res.json()).workspace.id as string
}

beforeAll(async () => {
  H = {
    workspaces: await import('@/server/handlers/workspaces/route'),
    decks: await import('@/server/handlers/decks/route'),
    notes: await import('@/server/handlers/notes/route'),
    noteDetail: await import('@/server/handlers/notes/[id]/route'),
    adminMembers: await import('@/server/handlers/admin/members/route'),
  }
  W = await createWorkspace('W1')
  addPageWorkspaceMember({ workspaceId: W, principalId: 'actor-editor', role: 'editor' })
  token = issueMemberSession({ workspaceId: W, principalId: 'actor-editor' }).token
  W2 = await createWorkspace('W2')
  addPageWorkspaceMember({ workspaceId: W2, principalId: 'actor-editor-2', role: 'editor' })
  token2 = issueMemberSession({ workspaceId: W2, principalId: 'actor-editor-2' }).token

  ownDeck = (await (await H.decks.POST(post('decks', 'member', { name: 'W1 deck' }))).json()).deck
    .id as number
  otherDeck = (await (await H.decks.POST(post('decks', 'member2', { name: 'W2 deck' }))).json())
    .deck.id as number
  ownNote = (await (await H.notes.POST(post('notes', 'member', { title: 'W1 note' }))).json()).note
    .id as number
  otherNote = (await (await H.notes.POST(post('notes', 'member2', { title: 'W2 note' }))).json())
    .note.id as number
})

describe('the member seat', () => {
  it('reaches the decks and notes reads', async () => {
    expect((await H.decks.GET(get('decks', 'member'))).status).toBe(200)
    expect((await H.notes.GET(get('notes', 'member'))).status).toBe(200)
  })

  it('lists its own workspace\u2019s decks and not the other workspace\u2019s', async () => {
    // `getDeckSummaries` declared a scope and applied none until this change: the list answered the
    // member 200 with every workspace's decks in it.
    const body = await (await H.decks.GET(get('decks', 'member'))).json()
    const ids = (body.decks as { id: number }[]).map((deck) => deck.id)
    expect(ids).toContain(ownDeck)
    expect(ids).not.toContain(otherDeck)
  })

  it('opens the note detail for its own workspace and answers 404 for the other', async () => {
    // The list reaches the member, so the row it returned has to open (#7089's scoped read).
    expect((await detail(ownNote, 'member')).status).toBe(200)
    const foreign = await detail(otherNote, 'member')
    expect(foreign.status).toBe(404)
    expect((await foreign.json()).error).toBe('not found')
  })

  it('is refused an admin surface, and the refusal says which one', async () => {
    const res = await H.adminMembers.GET(get(`admin/members?workspaceId=${W}`, 'member'))
    expect(res.status).toBe(403)
    expect((await res.json()).code).toBe('not_owner')
  })

  it('leaves the owner on both', async () => {
    expect((await H.decks.GET(get('decks', 'owner'))).status).toBe(200)
    const admin = await H.adminMembers.GET(get(`admin/members?workspaceId=${W}`, 'owner'))
    expect(admin.status).toBe(200)
  })
})
