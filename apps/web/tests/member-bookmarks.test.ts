/**
 * LH-AUTH: bookmarks are per-user data, so a member reads and writes their own.
 *
 * The route was written for the install owner and never revisited: `requirePrincipal(req,
 * { workspaceId })` refused every member session with 403 not_owner before the bookmark repo,
 * which already scopes every row by `userId`, was ever reached. The gate is now the workspace
 * seat (`pageScope` plus `allowMember`), and the rows a caller sees are their own actor id's.
 */
import { mkdtempSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { beforeAll, expect, it } from 'vitest'
import { addPageWorkspaceMember, issueMemberSession } from '@learning-hub/db'
import { ownerHeaders } from './helpers/principal'

process.env.LEARNING_HUB_DB = join(mkdtempSync(join(tmpdir(), 'lh-member-bookmarks-')), 'db.sqlite')

const MEMBER = 'actor-bookmarks-1'
const OTHER = 'actor-bookmarks-2'

let H: {
  workspaces: typeof import('@/server/handlers/workspaces/route')
  pages: typeof import('@/server/handlers/pages/route')
  bookmarks: typeof import('@/server/handlers/bookmarks/route')
  bookmark: typeof import('@/server/handlers/bookmarks/[id]/route')
}

beforeAll(async () => {
  H = {
    workspaces: await import('@/server/handlers/workspaces/route'),
    pages: await import('@/server/handlers/pages/route'),
    bookmarks: await import('@/server/handlers/bookmarks/route'),
    bookmark: await import('@/server/handlers/bookmarks/[id]/route'),
  }
})

const ctx = (id: string) => ({ params: Promise.resolve({ id }) })

const ownerReq = (path: string, method = 'GET', body?: unknown) =>
  new Request(`http://localhost/api/${path}`, {
    method,
    headers: {
      ...ownerHeaders(),
      ...(body === undefined ? {} : { 'content-type': 'application/json' }),
    },
    body: body === undefined ? undefined : JSON.stringify(body),
  })

const memberReq = (token: string, path: string, method = 'GET', body?: unknown) =>
  new Request(`http://localhost/api/${path}`, {
    method,
    headers: {
      cookie: `lh_session=${encodeURIComponent(token)}`,
      host: 'localhost',
      'sec-fetch-site': 'same-origin',
      ...(body === undefined ? {} : { 'content-type': 'application/json' }),
    },
    body: body === undefined ? undefined : JSON.stringify(body),
  })

type List = {
  groups: { bookmarks: { id: string }[] }[]
  ungrouped: { id: string }[]
}
const ids = (list: List) => [
  ...list.groups.flatMap((g) => g.bookmarks.map((b) => b.id)),
  ...list.ungrouped.map((b) => b.id),
]

it('a member reads their own bookmarks, and not the owner or another member', async () => {
  const { workspace } = await (
    await H.workspaces.POST(ownerReq('workspaces', 'POST', { action: 'create', name: 'Bookmarks' }))
  ).json()
  const workspaceId = workspace.id as string
  const created = await (
    await H.pages.POST(ownerReq(`pages?workspaceId=${workspaceId}`, 'POST', { title: 'Saved' }))
  ).json()
  const pageId = created.page.id as string

  const ownerAdd = await H.bookmarks.POST(
    ownerReq(`bookmarks?workspaceId=${workspaceId}`, 'POST', { kind: 'page', target: pageId }),
  )
  expect(ownerAdd.status).toBe(201)
  const ownerBookmarkId = ((await ownerAdd.json()).bookmark as { id: string }).id

  addPageWorkspaceMember({ workspaceId, principalId: MEMBER, role: 'editor' })
  addPageWorkspaceMember({ workspaceId, principalId: OTHER, role: 'editor' })
  const mine = issueMemberSession({ workspaceId, principalId: MEMBER }).token
  const theirs = issueMemberSession({ workspaceId, principalId: OTHER }).token

  const memberAdd = await H.bookmarks.POST(
    memberReq(mine, `bookmarks?workspaceId=${workspaceId}`, 'POST', {
      kind: 'url',
      target: 'https://example.com/member',
    }),
  )
  expect(memberAdd.status).toBe(201)
  const memberBookmarkId = ((await memberAdd.json()).bookmark as { id: string }).id

  const memberList = (await (
    await H.bookmarks.GET(memberReq(mine, `bookmarks?workspaceId=${workspaceId}`))
  ).json()) as List
  expect(ids(memberList)).toEqual([memberBookmarkId])

  const otherList = (await (
    await H.bookmarks.GET(memberReq(theirs, `bookmarks?workspaceId=${workspaceId}`))
  ).json()) as List
  expect(ids(otherList)).toEqual([])

  const ownerList = (await (
    await H.bookmarks.GET(ownerReq(`bookmarks?workspaceId=${workspaceId}`))
  ).json()) as List
  expect(ids(ownerList)).toEqual([ownerBookmarkId])

  // The owner's bookmark is not addressable by a member: the repo scopes the delete by userId,
  // so the row is not found rather than refused, and the owner's list is untouched.
  const steal = await H.bookmark.DELETE(
    memberReq(mine, `bookmarks/${ownerBookmarkId}?workspaceId=${workspaceId}`, 'DELETE'),
    ctx(ownerBookmarkId),
  )
  expect(steal.status).toBe(404)
  const stillThere = (await (
    await H.bookmarks.GET(ownerReq(`bookmarks?workspaceId=${workspaceId}`))
  ).json()) as List
  expect(ids(stillThere)).toEqual([ownerBookmarkId])

  const own = await H.bookmark.DELETE(
    memberReq(mine, `bookmarks/${memberBookmarkId}?workspaceId=${workspaceId}`, 'DELETE'),
    ctx(memberBookmarkId),
  )
  expect(own.status).toBe(200)
})
