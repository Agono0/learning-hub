/**
 * LH-AUTH: what each role actually gets from the member-facing routes.
 *
 * The member walk (member-reach.test.ts) proves a plain member is not refused and nothing throws.
 * This proves the other direction, the one that leaks: what a viewer, an editor, the owner and a
 * non-member each get from the same call. Over-permission is the direction nobody tests, and this
 * repo handed a seated member, viewer included, the owner role in two separate places tonight.
 *
 * It prints the whole matrix, so a diff shows exactly which cell moved rather than only that the
 * count changed, and it asserts the refusals as well as the successes.
 */
import { type RouteModules, routes } from './helpers/json'
import { mkdtempSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { beforeAll, describe, expect, it } from 'vitest'
import { addPageWorkspaceMember, issueMemberSession } from '@learning-hub/db'
import { ownerHeaders } from './helpers/principal'

process.env.LEARNING_HUB_DB = join(mkdtempSync(join(tmpdir(), 'lh-matrix-')), 'db.sqlite')

const EDITOR = 'actor-matrix-editor'
const VIEWER = 'actor-matrix-viewer'
const OUTSIDER = 'actor-matrix-outsider'

let H: RouteModules = {}

beforeAll(async () => {
  H = routes({
    workspaces: await import('@/server/handlers/workspaces/route'),
    pages: await import('@/server/handlers/pages/route'),
    page: await import('@/server/handlers/pages/[id]/route'),
    blocks: await import('@/server/handlers/pages/[id]/blocks/route'),
    comments: await import('@/server/handlers/pages/[id]/comments/route'),
    threads: await import('@/server/handlers/pages/[id]/threads/route'),
    threadResolve: await import('@/server/handlers/pages/[id]/threads/[threadId]/resolve/route'),
    suggestions: await import('@/server/handlers/pages/[id]/suggestions/route'),
    mentions: await import('@/server/handlers/pages/[id]/mentions/route'),
    pageGraph: await import('@/server/handlers/pages/[id]/graph/route'),
    linkAnn: await import('@/server/handlers/pages/[id]/link-annotations/route'),
    anchors: await import('@/server/handlers/pages/[id]/anchors/route'),
    pageLinks: await import('@/server/handlers/pages/[id]/links/route'),
    accessReq: await import('@/server/handlers/pages/[id]/access-requests/route'),
    guests: await import('@/server/handlers/pages/[id]/guests/route'),
    inbox: await import('@/server/handlers/comments/inbox/route'),
    inboxRead: await import('@/server/handlers/comments/inbox/read/route'),
    comment: await import('@/server/handlers/comments/[id]/route'),
    hide: await import('@/server/handlers/comments/[id]/hide/route'),
    report: await import('@/server/handlers/comments/[id]/report/route'),
    graphQuery: await import('@/server/handlers/graph/query/route'),
    graphLocal: await import('@/server/handlers/graph/local/route'),
    graphFilters: await import('@/server/handlers/graph/filters/route'),
    graphPresets: await import('@/server/handlers/graph/presets/route'),
    graphStats: await import('@/server/handlers/graph/history/stats/route'),
    noteSearch: await import('@/server/handlers/note-search/route'),
    noteTags: await import('@/server/handlers/note-tags/route'),
    noteProps: await import('@/server/handlers/note-properties/route'),
    noteTemplates: await import('@/server/handlers/note-templates/route'),
    bookmarks: await import('@/server/handlers/bookmarks/route'),
    presence: await import('@/server/handlers/collab/presence/route'),
    ops: await import('@/server/handlers/collab/ops/route'),
    linksQuery: await import('@/server/handlers/links/query/route'),
    linksHealth: await import('@/server/handlers/links/health/route'),
    linksCommon: await import('@/server/handlers/links/common/route'),
    linksAmbiguous: await import('@/server/handlers/links/ambiguous/route'),
    daily: await import('@/server/handlers/pages/daily/route'),
    periodic: await import('@/server/handlers/periodic-notes/route'),
    pagesGraph: await import('@/server/handlers/pages/graph/route'),
    graphBridges: await import('@/server/handlers/pages/graph/bridges/route'),
    learningPath: await import('@/server/handlers/pages/learning-path/route'),
    pgBroken: await import('@/server/handlers/pages/graph/broken-links/route'),
    pgCommon: await import('@/server/handlers/pages/graph/common/route'),
    pgInsights: await import('@/server/handlers/pages/graph/insights/route'),
    pgMetrics: await import('@/server/handlers/pages/graph/metrics/route'),
    pgOrphans: await import('@/server/handlers/pages/graph/orphans/route'),
    pgPairs: await import('@/server/handlers/pages/graph/pairs/route'),
    pgSyntheses: await import('@/server/handlers/pages/graph/syntheses/route'),
    bottlenecks: await import('@/server/handlers/pages/learning-path/bottlenecks/route'),
    linksStats: await import('@/server/handlers/links/stats/route'),
    linksStatsVault: await import('@/server/handlers/links/stats/vault/route'),
    dailyTemplate: await import('@/server/handlers/pages/daily/template/route'),
    periodicTemplate: await import('@/server/handlers/periodic-notes/template/route'),
    mentionsIgnore: await import('@/server/handlers/mentions/ignore/route'),
  })
})

type Role = 'owner' | 'editor' | 'viewer' | 'outsider'
type Make = (path: string, method?: string, body?: unknown) => Request
type Route = { name: string; write: boolean; run: (mk: Make) => Promise<Response> }

const ctx = (params: Record<string, string>) => ({ params: Promise.resolve(params) })

describe('the role matrix', () => {
  it('measures every member-facing route for each role and asserts the refusals', async () => {
    const ownerReq = (path: string, method = 'GET', body?: unknown) =>
      new Request(`http://localhost/api/${path}`, {
        method,
        headers: {
          ...ownerHeaders(),
          ...(body === undefined ? {} : { 'content-type': 'application/json' }),
        },
        body: body === undefined ? undefined : JSON.stringify(body),
      })
    const { workspace } = await (
      await H.workspaces.POST(ownerReq('workspaces', 'POST', { action: 'create', name: 'Matrix' }))
    ).json()
    const workspaceId = workspace.id as string
    // Every role gets its own page, comment and thread. Do not "save time" by sharing one set
    // across the roles: a matrix that reuses one page, one comment and one thread measures the
    // order it ran in, not the roles. Concretely, when this file first shared them, the owner's
    // resolve closed the thread, so the editor's resolve answered 404 for a reason that had
    // nothing to do with being an editor, and the owner's report of the seeded comment made the
    // editor's report look allowed. Both read like role results and were not.
    let pageId = ''
    let commentId = ''
    let threadId = ''
    const fresh = async () => {
      const created = await (
        await H.pages.POST(
          ownerReq(`pages?workspaceId=${workspaceId}`, 'POST', { title: 'Matrixed' }),
        )
      ).json()
      pageId = created.page.id as string
      const c = await (
        await H.comments.POST(
          ownerReq(`pages/${pageId}/comments?workspaceId=${workspaceId}`, 'POST', { body: 'seed' }),
          ctx({ id: pageId }),
        )
      ).json()
      commentId = c?.comment?.id ?? c?.id ?? ''
      const t = await (
        await H.threads.POST(
          ownerReq(`pages/${pageId}/threads?workspaceId=${workspaceId}`, 'POST', {
            blockId: 'b1',
            startOffset: 0,
            endOffset: 3,
            quote: 'One',
          }),
          ctx({ id: pageId }),
        )
      ).json()
      threadId = t?.thread?.id ?? ''
    }

    addPageWorkspaceMember({ workspaceId, principalId: EDITOR, role: 'editor' })
    addPageWorkspaceMember({ workspaceId, principalId: VIEWER, role: 'viewer' })
    // A session needs a seat somewhere, so the non-member holds one in a second workspace and is
    // pointed at this one: seated, authenticated, and not a member of the workspace under test.
    const other = await (
      await H.workspaces.POST(
        ownerReq('workspaces', 'POST', { action: 'create', name: 'Elsewhere' }),
      )
    ).json()
    addPageWorkspaceMember({
      workspaceId: other.workspace.id as string,
      principalId: OUTSIDER,
      role: 'editor',
    })
    const cookies: Record<Role, string> = {
      owner: '',
      editor: issueMemberSession({ workspaceId, principalId: EDITOR }).token,
      viewer: issueMemberSession({ workspaceId, principalId: VIEWER }).token,
      outsider: issueMemberSession({
        workspaceId: other.workspace.id as string,
        principalId: OUTSIDER,
      }).token,
    }
    const mkFor =
      (role: Role): Make =>
      (path, method = 'GET', body) =>
        role === 'owner'
          ? ownerReq(path, method, body)
          : new Request(`http://localhost/api/${path}`, {
              method,
              headers: {
                cookie: `lh_session=${encodeURIComponent(cookies[role])}`,
                host: 'localhost',
                'sec-fetch-site': 'same-origin',
                ...(body === undefined ? {} : { 'content-type': 'application/json' }),
              },
              body: body === undefined ? undefined : JSON.stringify(body),
            })

    const s = `workspaceId=${workspaceId}`
    // Read at call time: each role gets a fresh page, so a captured id would point at a page
    // created for an earlier role.
    const p = () => `pageId=${pageId}`
    const month = new Date().toISOString().slice(0, 7)

    const ROUTES: Route[] = [
      {
        name: 'GET pages/[id]',
        write: false,
        run: (mk) => H.page.GET(mk(`pages/${pageId}?${s}`), ctx({ id: pageId })),
      },
      {
        name: 'GET pages/[id]/blocks',
        write: false,
        run: (mk) => H.blocks.GET(mk(`pages/${pageId}/blocks?${s}`), ctx({ id: pageId })),
      },
      {
        name: 'GET pages/[id]/comments',
        write: false,
        run: (mk) => H.comments.GET(mk(`pages/${pageId}/comments?${s}`), ctx({ id: pageId })),
      },
      {
        name: 'POST pages/[id]/comments',
        write: true,
        run: (mk) =>
          H.comments.POST(
            mk(`pages/${pageId}/comments?${s}`, 'POST', { body: 'from role' }),
            ctx({ id: pageId }),
          ),
      },
      {
        name: 'POST pages/[id]/threads',
        write: true,
        run: (mk) =>
          H.threads.POST(
            mk(`pages/${pageId}/threads?${s}`, 'POST', {
              blockId: 'b2',
              startOffset: 0,
              endOffset: 2,
              quote: 'Tw',
            }),
            ctx({ id: pageId }),
          ),
      },
      {
        name: 'POST threads/[threadId]/resolve',
        write: true,
        run: (mk) =>
          H.threadResolve.POST(
            mk(`pages/${pageId}/threads/${threadId}/resolve?${s}`, 'POST', {}),
            ctx({ id: pageId, threadId }),
          ),
      },
      {
        name: 'GET pages/[id]/suggestions',
        write: false,
        run: (mk) => H.suggestions.GET(mk(`pages/${pageId}/suggestions?${s}`), ctx({ id: pageId })),
      },
      {
        name: 'GET pages/[id]/mentions',
        write: false,
        run: (mk) => H.mentions.GET(mk(`pages/${pageId}/mentions?${s}`), ctx({ id: pageId })),
      },
      {
        name: 'GET pages/[id]/graph',
        write: false,
        run: (mk) => H.pageGraph.GET(mk(`pages/${pageId}/graph?${s}`), ctx({ id: pageId })),
      },
      {
        name: 'GET pages/[id]/link-annotations',
        write: false,
        run: (mk) =>
          H.linkAnn.GET(mk(`pages/${pageId}/link-annotations?${s}`), ctx({ id: pageId })),
      },
      {
        name: 'GET pages/[id]/anchors',
        write: false,
        run: (mk) => H.anchors.GET(mk(`pages/${pageId}/anchors?${s}`), ctx({ id: pageId })),
      },
      {
        name: 'GET pages/[id]/links',
        write: false,
        run: (mk) => H.pageLinks.GET(mk(`pages/${pageId}/links?${s}`), ctx({ id: pageId })),
      },
      {
        name: 'GET pages/[id]/access-requests',
        write: false,
        run: (mk) =>
          H.accessReq.GET(mk(`pages/${pageId}/access-requests?${s}`), ctx({ id: pageId })),
      },
      {
        name: 'GET pages/[id]/guests',
        write: false,
        run: (mk) => H.guests.GET(mk(`pages/${pageId}/guests?${s}`), ctx({ id: pageId })),
      },
      {
        name: 'GET comments/inbox',
        write: false,
        run: (mk) => H.inbox.GET(mk(`comments/inbox?${s}`)),
      },
      {
        name: 'POST comments/inbox/read',
        write: true,
        run: (mk) => H.inboxRead.POST(mk(`comments/inbox/read?${s}`, 'POST', { all: true })),
      },
      {
        name: "PATCH comments/[id] (owner's)",
        write: true,
        run: (mk) =>
          H.comment.PATCH(
            mk(`comments/${commentId}?${s}`, 'PATCH', { body: 'edited' }),
            ctx({ id: commentId }),
          ),
      },
      {
        name: 'POST comments/[id]/hide',
        write: true,
        run: (mk) =>
          H.hide.POST(
            mk(`comments/${commentId}/hide?${s}`, 'POST', { reason: 'spam' }),
            ctx({ id: commentId }),
          ),
      },
      {
        name: 'POST comments/[id]/report',
        write: true,
        run: (mk) =>
          H.report.POST(
            mk(`comments/${commentId}/report?${s}`, 'POST', { reason: 'spam' }),
            ctx({ id: commentId }),
          ),
      },
      {
        name: 'POST graph/query',
        write: false,
        run: (mk) => H.graphQuery.POST(mk(`graph/query?${s}`, 'POST', { filter: {} })),
      },
      {
        name: 'GET graph/local',
        write: false,
        run: (mk) => H.graphLocal.GET(mk(`graph/local?${s}&noteId=${pageId}`)),
      },
      {
        name: 'GET graph/filters',
        write: false,
        run: (mk) => H.graphFilters.GET(mk(`graph/filters?${s}`)),
      },
      {
        name: 'GET graph/presets',
        write: false,
        run: (mk) => H.graphPresets.GET(mk(`graph/presets?${s}`)),
      },
      {
        name: 'GET graph/history/stats',
        write: false,
        run: (mk) => H.graphStats.GET(mk(`graph/history/stats?${s}`)),
      },
      {
        name: 'GET note-search',
        write: false,
        run: (mk) => H.noteSearch.GET(mk(`note-search?${s}&q=matrix`)),
      },
      { name: 'GET note-tags', write: false, run: (mk) => H.noteTags.GET(mk(`note-tags?${s}`)) },
      {
        name: 'GET note-properties',
        write: false,
        run: (mk) => H.noteProps.GET(mk(`note-properties?${s}`)),
      },
      {
        name: 'GET note-templates',
        write: false,
        run: (mk) => H.noteTemplates.GET(mk(`note-templates?${s}`)),
      },
      { name: 'GET bookmarks', write: false, run: (mk) => H.bookmarks.GET(mk(`bookmarks?${s}`)) },
      {
        name: 'GET collab/presence',
        write: false,
        run: (mk) => H.presence.GET(mk(`collab/presence?${s}&${p()}`)),
      },
      {
        name: 'GET collab/ops',
        write: false,
        run: (mk) => H.ops.GET(mk(`collab/ops?${s}&${p()}`)),
      },
      {
        name: 'GET links/query',
        write: false,
        run: (mk) => H.linksQuery.GET(mk(`links/query?${s}&${p()}`)),
      },
      {
        name: 'GET links/health',
        write: false,
        run: (mk) => H.linksHealth.GET(mk(`links/health?${s}`)),
      },
      {
        name: 'GET links/common',
        write: false,
        run: (mk) => H.linksCommon.GET(mk(`links/common?${s}&a=${pageId}&b=${pageId}`)),
      },
      {
        name: 'GET links/ambiguous',
        write: false,
        run: (mk) => H.linksAmbiguous.GET(mk(`links/ambiguous?${s}`)),
      },
      {
        name: 'GET pages/daily',
        write: false,
        run: (mk) => H.daily.GET(mk(`pages/daily?${s}&month=${month}`)),
      },
      {
        name: 'GET periodic-notes',
        write: false,
        run: (mk) => H.periodic.GET(mk(`periodic-notes?${s}&kind=weekly`)),
      },
      {
        name: 'GET pages/graph',
        write: false,
        run: (mk) => H.pagesGraph.GET(mk(`pages/graph?${s}`)),
      },
      {
        name: 'GET pages/graph/bridges',
        write: false,
        run: (mk) => H.graphBridges.GET(mk(`pages/graph/bridges?${s}`)),
      },
      {
        name: 'GET pages/learning-path',
        write: false,
        run: (mk) => H.learningPath.GET(mk(`pages/learning-path?${s}`)),
      },
      {
        name: 'GET pages/graph/broken-links',
        write: false,
        run: (mk) => H.pgBroken.GET(mk(`pages/graph/broken-links?${s}`)),
      },
      {
        name: 'GET pages/graph/common',
        write: false,
        run: (mk) => H.pgCommon.GET(mk(`pages/graph/common?${s}&from=${pageId}&to=${pageId}`)),
      },
      {
        name: 'GET pages/graph/insights',
        write: false,
        run: (mk) => H.pgInsights.GET(mk(`pages/graph/insights?${s}`)),
      },
      {
        name: 'GET pages/graph/metrics',
        write: false,
        run: (mk) => H.pgMetrics.GET(mk(`pages/graph/metrics?${s}`)),
      },
      {
        name: 'GET pages/graph/orphans',
        write: false,
        run: (mk) => H.pgOrphans.GET(mk(`pages/graph/orphans?${s}`)),
      },
      {
        name: 'GET pages/graph/pairs',
        write: false,
        run: (mk) => H.pgPairs.GET(mk(`pages/graph/pairs?${s}`)),
      },
      {
        name: 'GET pages/graph/syntheses',
        write: false,
        run: (mk) => H.pgSyntheses.GET(mk(`pages/graph/syntheses?${s}`)),
      },
      {
        name: 'GET pages/learning-path/bottlenecks',
        write: false,
        run: (mk) => H.bottlenecks.GET(mk(`pages/learning-path/bottlenecks?${s}`)),
      },
      {
        name: 'GET links/stats',
        write: false,
        run: (mk) => H.linksStats.GET(mk(`links/stats?${s}&${p()}`)),
      },
      {
        name: 'GET links/stats/vault',
        write: false,
        run: (mk) => H.linksStatsVault.GET(mk(`links/stats/vault?${s}`)),
      },
      {
        name: 'GET pages/daily/template',
        write: false,
        run: (mk) => H.dailyTemplate.GET(mk(`pages/daily/template?${s}`)),
      },
      {
        name: 'GET periodic-notes/template',
        write: false,
        run: (mk) => H.periodicTemplate.GET(mk(`periodic-notes/template?${s}&kind=weekly`)),
      },
      {
        name: 'POST mentions/ignore',
        write: true,
        run: (mk) =>
          H.mentionsIgnore.POST(
            mk(`mentions/ignore?${s}`, 'POST', {
              sourcePageId: pageId,
              targetPageId: pageId,
              scope: 'target',
            }),
          ),
      },
    ]

    const ROLES: Role[] = ['owner', 'editor', 'viewer', 'outsider']
    const matrix: Record<string, Record<Role, string>> = {}
    for (const route of ROUTES)
      matrix[route.name] = { owner: '', editor: '', viewer: '', outsider: '' }
    for (const role of ROLES) {
      await fresh()
      const mk = mkFor(role)
      for (const route of ROUTES) {
        try {
          const res = await route.run(mk)
          matrix[route.name][role] = String(res.status)
        } catch (e) {
          matrix[route.name][role] = 'THREW'
          void e
        }
      }
    }

    const header = `${'route'.padEnd(34)}${ROLES.map((r) => r.padEnd(10)).join('')}`
    const lines = ROUTES.map(
      (r) => `${r.name.padEnd(34)}${ROLES.map((role) => matrix[r.name][role].padEnd(10)).join('')}`,
    )
    console.log(`\n=== LH-AUTH ROLE MATRIX ===\n${header}\n${lines.join('\n')}\n=== end ===\n`)

    // Nothing may throw or answer 5xx for any role: that is a guard letting a request through to
    // code that assumed an owner.
    const broken = ROUTES.flatMap((r) =>
      ROLES.filter(
        (role) => matrix[r.name][role] === 'THREW' || matrix[r.name][role].startsWith('5'),
      ).map((role) => `${r.name} as ${role}: ${matrix[r.name][role]}`),
    )
    expect(broken).toEqual([])

    // A non-member holds a session but no seat. Nothing may be admitted.
    const admitted = ROUTES.filter((r) => Number(matrix[r.name].outsider) < 400).map(
      (r) => `${r.name}: ${matrix[r.name].outsider}`,
    )
    expect(admitted).toEqual([])

    const cell = (name: string, role: Role) => Number(matrix[name][role])

    // The owner: every write is admitted except reporting your own comment, which is refused for
    // the owner too.
    expect(
      ROUTES.filter((r) => r.write && cell(r.name, 'owner') >= 400).map((r) => r.name),
    ).toEqual(['POST comments/[id]/report'])

    // An editor: writes are admitted, except editing someone else's comment (403 by ownership, not
    // by role) and hiding one, which is the owner's.
    expect(
      ROUTES.filter((r) => r.write && cell(r.name, 'editor') >= 400).map(
        (r) => `${r.name}=${matrix[r.name].editor}`,
      ),
    ).toEqual(["PATCH comments/[id] (owner's)=403", 'POST comments/[id]/hide=403'])

    // A viewer: read-only. Every write is refused, and this is the assertion that matters, because
    // a write admitted to a viewer is the direction that leaks. The single exception is marking
    // your own comment inbox read, which is the viewer's own state and not the page's.
    expect(
      ROUTES.filter((r) => r.write && cell(r.name, 'viewer') < 400).map((r) => r.name),
    ).toEqual(['POST comments/inbox/read'])

    // The page's access state: who asked for access and who is a guest. Both are gated at
    // sharing.invite, the capability that governs granting access, so a viewer and a commenter are
    // refused and an editor (who holds sharing.invite) keeps the list. 404 is this codebase's
    // refusal shape for a page role: a refusal never confirms that the page or the list exists.
    expect(
      ['GET pages/[id]/access-requests', 'GET pages/[id]/guests'].map(
        (n) => `${n} viewer=${matrix[n].viewer} editor=${matrix[n].editor}`,
      ),
    ).toEqual([
      'GET pages/[id]/access-requests viewer=404 editor=200',
      'GET pages/[id]/guests viewer=404 editor=200',
    ])
  })
})
