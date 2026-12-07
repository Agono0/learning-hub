/**
 * LH-AUTH: who can resolve or reopen a thread through POST /api/threads/[id]/resolve|reopen.
 *
 * The pages-scoped pair asks for content.comment on the page, so a viewer is refused there
 * (role-matrix.test.ts). This route took only the workspace seat, so a viewer, who holds a seat and
 * may not comment, could change any thread by id. This runs real roles against the threads-scoped
 * route and asserts the viewer is refused and the thread is untouched, and an editor still works.
 */
import { mkdtempSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { beforeAll, describe, expect, it } from 'vitest'
import { addPageWorkspaceMember, issueMemberSession } from '@learning-hub/db'
import { findCommentThreadAnywhere } from '@learning-hub/db/repos/comments'
import { routes, type RouteModules } from './helpers/json'
import { ownerHeaders } from './helpers/principal'

process.env.LEARNING_HUB_DB = join(mkdtempSync(join(tmpdir(), 'lh-tgrant-')), 'db.sqlite')

const EDITOR = 'actor-tgrant-editor'
const VIEWER = 'actor-tgrant-viewer'
let H: RouteModules = {}

beforeAll(async () => {
  H = routes({
    workspaces: await import('@/server/handlers/workspaces/route'),
    pages: await import('@/server/handlers/pages/route'),
    threads: await import('@/server/handlers/pages/[id]/threads/route'),
    resolve: await import('@/server/handlers/threads/[id]/resolve/route'),
    reopen: await import('@/server/handlers/threads/[id]/reopen/route'),
  })
})

const ctx = (params: Record<string, string>) => ({ params: Promise.resolve(params) })

describe('threads-scoped resolve and reopen ask for the page grant', () => {
  it('refuses a viewer, leaves the thread alone, and admits an editor', async () => {
    const owner = (path: string, method = 'GET', body?: unknown) =>
      new Request(`http://localhost/api/${path}`, {
        method,
        headers: {
          ...ownerHeaders(),
          ...(body === undefined ? {} : { 'content-type': 'application/json' }),
        },
        body: body === undefined ? undefined : JSON.stringify(body),
      })
    const { workspace } = await (
      await H.workspaces.POST(owner('workspaces', 'POST', { action: 'create', name: 'Grant' }))
    ).json()
    const workspaceId = workspace.id as string
    addPageWorkspaceMember({ workspaceId, principalId: EDITOR, role: 'editor' })
    addPageWorkspaceMember({ workspaceId, principalId: VIEWER, role: 'viewer' })
    const as = (principalId: string) => ({
      cookie: `lh_session=${encodeURIComponent(issueMemberSession({ workspaceId, principalId }).token)}`,
      host: 'localhost',
      'sec-fetch-site': 'same-origin',
    })
    const post = (id: string, who: string, verb: 'resolve' | 'reopen') =>
      H[verb].POST(
        new Request(`http://localhost/api/threads/${id}/${verb}`, {
          method: 'POST',
          headers: as(who),
        }),
        ctx({ id }),
      )

    const { page } = await (
      await H.pages.POST(owner(`pages?workspaceId=${workspaceId}`, 'POST', { title: 'Grant page' }))
    ).json()
    const pageId = page.id as string
    const mkThread = async () =>
      (
        await (
          await H.threads.POST(
            owner(`pages/${pageId}/threads?workspaceId=${workspaceId}`, 'POST', {
              blockId: 'b1',
              startOffset: 0,
              endOffset: 3,
              quote: 'One',
            }),
            ctx({ id: pageId }),
          )
        ).json()
      ).thread.id as string

    const t1 = await mkThread()
    expect((await post(t1, VIEWER, 'resolve')).status).toBeGreaterThanOrEqual(400)
    expect(findCommentThreadAnywhere(t1)?.resolvedAt).toBeNull()

    expect((await post(t1, EDITOR, 'resolve')).status).toBe(200)
    expect(findCommentThreadAnywhere(t1)?.resolvedAt).not.toBeNull()
    expect((await post(t1, VIEWER, 'reopen')).status).toBeGreaterThanOrEqual(400)
    expect(findCommentThreadAnywhere(t1)?.resolvedAt).not.toBeNull()
    expect((await post(t1, EDITOR, 'reopen')).status).toBe(200)
  })
})
