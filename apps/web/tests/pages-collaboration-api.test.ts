/**
 * The collaboration routes of spec 04 (PGS-310 to PGS-325) over a real database: the footer
 * discussion, inline threads, inheritance break and restore, the link row, access requests and
 * their approval, guests, and suggestion accept and reject. Each route is scoped by workspaceId,
 * so a page in another workspace answers 403 rather than leaking.
 */
import { ownerActorId, ownerHeaders } from './helpers/principal'
import { mkdtempSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { expect, it } from 'vitest'
process.env.LEARNING_HUB_DB = join(mkdtempSync(join(tmpdir(), 'pagescollab-')), 'db.sqlite')
const req = (path: string, method = 'GET', body?: unknown) =>
  new Request(`http://localhost/api/${path}`, {
    method,
    headers: {
      ...ownerHeaders(),
      ...(body === undefined ? {} : { 'content-type': 'application/json' }),
    },
    body: body === undefined ? undefined : JSON.stringify(body),
  })
const ctx = (id: string) => ({ params: Promise.resolve({ id }) })
const ctx2 = (id: string, requestId: string) => ({ params: Promise.resolve({ id, requestId }) })
const ctxGuest = (id: string, guestId: string) => ({ params: Promise.resolve({ id, guestId }) })
const ctxSug = (id: string, suggestionId: string) => ({
  params: Promise.resolve({ id, suggestionId }),
})

it('runs the collaboration surface end to end', async () => {
  const pages = await import('@/server/handlers/pages/route')
  const page = await import('@/server/handlers/pages/[id]/route')
  const comments = await import('@/server/handlers/pages/[id]/comments/route')
  const threads = await import('@/server/handlers/pages/[id]/threads/route')
  const threadActions = await import('@/server/handlers/threads/[id]/resolve/route')
  const threadReopen = await import('@/server/handlers/threads/[id]/reopen/route')
  const permissions = await import('@/server/handlers/pages/[id]/permissions/route')
  const linkAccess = await import('@/server/handlers/pages/[id]/link-access/route')
  const linkRevoke = await import('@/server/handlers/pages/[id]/link-access/revoke/route')
  const requests = await import('@/server/handlers/pages/[id]/access-requests/route')
  const decide =
    await import('@/server/handlers/pages/[id]/access-requests/[requestId]/decide/route')
  const guests = await import('@/server/handlers/pages/[id]/guests/route')
  const guest = await import('@/server/handlers/pages/[id]/guests/[guestId]/route')
  const suggestions = await import('@/server/handlers/pages/[id]/suggestions/route')
  const accept =
    await import('@/server/handlers/pages/[id]/suggestions/[suggestionId]/accept/route')
  const reject =
    await import('@/server/handlers/pages/[id]/suggestions/[suggestionId]/reject/route')
  const workspaces = await import('@/server/handlers/workspaces/route')

  const w = await (
    await workspaces.POST(req('workspaces', 'POST', { action: 'create', name: 'Collab' }))
  ).json()
  const scope = `workspaceId=${w.workspace.id}`
  const doc = (
    await (
      await pages.POST(
        req(`pages?${scope}`, 'POST', { title: 'Doc', markdown: '# Doc\n\nHello world\n' }),
      )
    ).json()
  ).page

  // Comments: a footer comment and an inline thread, with the header count.
  const footer = await comments.POST(
    req(`pages/${doc.id}/comments?${scope}`, 'POST', { body: 'First note' }),
    ctx(doc.id),
  )
  expect(footer.status).toBe(201)
  const listed = await (
    await comments.GET(req(`pages/${doc.id}/comments?${scope}`), ctx(doc.id))
  ).json()
  expect(listed.count).toBe(1)
  expect(listed.discussion.map((c: { body: string }) => c.body)).toEqual(['First note'])

  const created = await (
    await threads.POST(
      req(`pages/${doc.id}/threads?${scope}`, 'POST', {
        blockId: 'b1',
        startOffset: 0,
        endOffset: 5,
        quote: 'Hello',
      }),
      ctx(doc.id),
    )
  ).json()
  const inline = await comments.POST(
    req(`pages/${doc.id}/comments?${scope}`, 'POST', {
      body: 'On the quote',
      threadId: created.thread.id,
      mentions: ['u9'],
    }),
    ctx(doc.id),
  )
  expect(inline.status).toBe(201)
  const resolved = await threadActions.POST(
    req(`threads/${created.thread.id}/resolve`, 'POST'),
    ctx(created.thread.id),
  )
  expect((await resolved.json()).thread.resolvedAt).not.toBeNull()
  const reopened = await threadReopen.POST(
    req(`threads/${created.thread.id}/reopen`, 'POST'),
    ctx(created.thread.id),
  )
  expect((await reopened.json()).thread.resolvedAt).toBeNull()
  const afterThreads = await (
    await comments.GET(req(`pages/${doc.id}/comments?${scope}&scope=inline`), ctx(doc.id))
  ).json()
  expect(afterThreads.threads).toHaveLength(1)
  expect(afterThreads.threads[0].comments).toHaveLength(1)

  // Scoping: no workspaceId is a 400, another workspace is a 403.
  expect((await comments.GET(req(`pages/${doc.id}/comments`), ctx(doc.id))).status).toBe(400)
  expect(
    (
      await comments.GET(
        req(`pages/${doc.id}/comments?workspaceId=00000000000000000000000009`),
        ctx(doc.id),
      )
    ).status,
  ).toBe(403)

  // Permissions: break once, refuse a second break, restore over direct rows needs the confirm.
  const initial = await (
    await permissions.GET(req(`pages/${doc.id}/permissions?${scope}`), ctx(doc.id))
  ).json()
  expect(initial.inheritPermissions).toBe(true)
  expect(initial.link.state).toBe('off')
  expect(initial.people).toEqual([])
  const broken = await (
    await permissions.POST(
      req(`pages/${doc.id}/permissions?${scope}`, 'POST', { inherit: false }),
      ctx(doc.id),
    )
  ).json()
  expect(broken.settings.inheritPermissions).toBe(false)
  expect(
    (
      await permissions.POST(
        req(`pages/${doc.id}/permissions?${scope}`, 'POST', { inherit: false }),
        ctx(doc.id),
      )
    ).status,
  ).toBe(409)

  // The link: on to anyone at comment, then revoked onto a new address.
  const linkOn = await (
    await linkAccess.POST(
      req(`pages/${doc.id}/link-access?${scope}`, 'POST', { state: 'anyone', level: 'comment' }),
      ctx(doc.id),
    )
  ).json()
  expect(linkOn.link.state).toBe('anyone')
  expect(linkOn.link.level).toBe('comment')
  expect(linkOn.link.address).toBeTruthy()
  const revoked = await (
    await linkRevoke.POST(req(`pages/${doc.id}/link-access/revoke?${scope}`, 'POST'), ctx(doc.id))
  ).json()
  expect(revoked.link.address).not.toBe(linkOn.link.address)
  expect(revoked.link.state).toBe('anyone')

  // Access requests: one open at a time, approved once, and the approval writes the direct row.
  const asked = await requests.POST(
    req(`pages/${doc.id}/access-requests?${scope}`, 'POST', { level: 'comment', note: 'please' }),
    ctx(doc.id),
  )
  expect(asked.status).toBe(201)
  const request = (await asked.json()).request
  expect(
    (
      await requests.POST(
        req(`pages/${doc.id}/access-requests?${scope}`, 'POST', { level: 'view' }),
        ctx(doc.id),
      )
    ).status,
  ).toBe(409)
  const decided = await (
    await decide.POST(
      req(`pages/${doc.id}/access-requests/${request.id}/decide?${scope}`, 'POST', {
        approve: true,
        level: 'edit',
      }),
      ctx2(doc.id, request.id),
    )
  ).json()
  expect(decided.request.state).toBe('approved')
  expect(
    (
      await decide.POST(
        req(`pages/${doc.id}/access-requests/${request.id}/decide?${scope}`, 'POST', {
          approve: false,
        }),
        ctx2(doc.id, request.id),
      )
    ).status,
  ).toBe(409)
  const shared = await (
    await permissions.GET(req(`pages/${doc.id}/permissions?${scope}`), ctx(doc.id))
  ).json()
  expect(shared.people).toEqual([
    {
      // LH-AUTH: the approval writes the requester's real actor id. 'local' was the pre-auth
      // constant that made every caller the same person.
      id: ownerActorId(),
      displayName: ownerActorId(),
      level: 'edit',
      source: { kind: 'direct' },
      isOwner: false,
    },
  ])

  // Restoring inheritance drops the direct rows, but only after the confirm.
  const confirm = await permissions.POST(
    req(`pages/${doc.id}/permissions?${scope}`, 'POST', { inherit: true }),
    ctx(doc.id),
  )
  expect(confirm.status).toBe(409)
  expect((await confirm.json()).confirm.params.count).toBe(1)
  const restored = await (
    await permissions.POST(
      req(`pages/${doc.id}/permissions?${scope}`, 'POST', { inherit: true, confirm: true }),
      ctx(doc.id),
    )
  ).json()
  expect(restored.removed).toBe(1)
  expect(restored.settings.inheritPermissions).toBe(true)

  // Guests: invite, list with the page count, then remove and lose the access.
  const invited = await guests.POST(
    req(`pages/${doc.id}/guests?${scope}`, 'POST', { email: 'sara@example.com', level: 'view' }),
    ctx(doc.id),
  )
  expect(invited.status).toBe(201)
  const guestRow = (await invited.json()).guest
  expect(guestRow.email).toBe('sara@example.com')
  const guestList = await (
    await guests.GET(req(`pages/${doc.id}/guests?${scope}`), ctx(doc.id))
  ).json()
  expect(guestList.guests.map((g: { id: string }) => g.id)).toEqual([guestRow.id])
  expect(guestList.guests[0].badge.params.count).toBe(1)
  expect(
    (
      await guest.DELETE(
        req(`pages/${doc.id}/guests/${guestRow.id}?${scope}`, 'DELETE'),
        ctxGuest(doc.id, guestRow.id),
      )
    ).status,
  ).toBe(200)
  const afterRemoval = await (
    await guests.GET(req(`pages/${doc.id}/guests?${scope}`), ctx(doc.id))
  ).json()
  expect(afterRemoval.guests).toEqual([])

  // Suggestions: accept applies the text to the page, reject leaves it alone.
  const proposed = await (
    await suggestions.POST(
      req(`pages/${doc.id}/suggestions?${scope}`, 'POST', {
        blockId: 'b1',
        kind: 'insert',
        startOffset: 5,
        endOffset: 5,
        text: ' there',
      }),
      ctx(doc.id),
    )
  ).json()
  const accepted = await (
    await accept.POST(
      req(`pages/${doc.id}/suggestions/${proposed.suggestion.id}/accept?${scope}`, 'POST', {
        blockText: 'Hello world',
      }),
      ctxSug(doc.id, proposed.suggestion.id),
    )
  ).json()
  expect(accepted.blockText).toBe('Hello there world')
  expect(accepted.suggestion.state).toBe('accepted')
  const afterAccept = await (await page.GET(req(`pages/${doc.id}?${scope}`), ctx(doc.id))).json()
  expect(afterAccept.markdown).toContain('Hello there world')

  const second = await (
    await suggestions.POST(
      req(`pages/${doc.id}/suggestions?${scope}`, 'POST', {
        blockId: 'b1',
        kind: 'delete',
        startOffset: 0,
        endOffset: 5,
        text: 'Hello',
      }),
      ctx(doc.id),
    )
  ).json()
  const rejected = await (
    await reject.POST(
      req(`pages/${doc.id}/suggestions/${second.suggestion.id}/reject?${scope}`, 'POST'),
      ctxSug(doc.id, second.suggestion.id),
    )
  ).json()
  expect(rejected.suggestion.state).toBe('rejected')
  const afterReject = await (await page.GET(req(`pages/${doc.id}?${scope}`), ctx(doc.id))).json()
  expect(afterReject.markdown).toContain('Hello there world')

  // A suggestion whose block text moved is marked stale rather than applied to the wrong place.
  const third = await (
    await suggestions.POST(
      req(`pages/${doc.id}/suggestions?${scope}`, 'POST', {
        blockId: 'b1',
        kind: 'insert',
        startOffset: 0,
        endOffset: 0,
        text: 'x',
      }),
      ctx(doc.id),
    )
  ).json()
  const stale = await accept.POST(
    req(`pages/${doc.id}/suggestions/${third.suggestion.id}/accept?${scope}`, 'POST', {
      blockText: 'Text that is gone',
    }),
    ctxSug(doc.id, third.suggestion.id),
  )
  expect(stale.status).toBe(409)
  const open = await (
    await suggestions.GET(req(`pages/${doc.id}/suggestions?${scope}&state=stale`), ctx(doc.id))
  ).json()
  expect(open.suggestions.map((s: { id: string }) => s.id)).toEqual([third.suggestion.id])
})
