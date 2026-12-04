/**
 * Which routes a plain member can reach, measured rather than read: every member-facing route
 * #1541 and #1556 admit, driven with a real member session, asserting what each answers. It
 * prints the table so a diff shows what moved.
 *
 * Transport caveat: this drives the real handlers with a real member session row (the same
 * `issueMemberSession` invite acceptance calls) and a real database, in process. A loopback HTTP
 * server cannot be reached from this sandbox, so the walk is one layer below the socket, not a
 * reading of the guards.
 */
import { type Body, type RouteModules, routes } from './helpers/json'
import { mkdtempSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { beforeAll, describe, expect, it } from 'vitest'
import { addPageWorkspaceMember, issueMemberSession } from '@learning-hub/db'
import { ownerHeaders } from './helpers/principal'

process.env.LEARNING_HUB_DB = join(mkdtempSync(join(tmpdir(), 'lh-walk-')), 'db.sqlite')

const MEMBER = 'actor-walk-1'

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
    reactions: await import('@/server/handlers/comments/[id]/reactions/route'),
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
    aiAsk: await import('@/server/handlers/ai/ask/route'),
  })
})

type Row = { route: string; status: string; note: string }
const rows: Row[] = []

const ownerReq = (path: string, method = 'GET', body?: unknown) =>
  new Request(`http://localhost/api/${path}`, {
    method,
    headers: {
      ...ownerHeaders(),
      ...(body === undefined ? {} : { 'content-type': 'application/json' }),
    },
    body: body === undefined ? undefined : JSON.stringify(body),
  })

let memberCookie = ''
const memberReq = (path: string, method = 'GET', body?: unknown) =>
  new Request(`http://localhost/api/${path}`, {
    method,
    headers: {
      cookie: `lh_session=${encodeURIComponent(memberCookie)}`,
      host: 'localhost',
      'sec-fetch-site': 'same-origin',
      ...(body === undefined ? {} : { 'content-type': 'application/json' }),
    },
    body: body === undefined ? undefined : JSON.stringify(body),
  })

const ctx = (params: Record<string, string>) => ({ params: Promise.resolve(params) })

function summary(body: Body): string {
  if (body === null || typeof body !== 'object') return String(body).slice(0, 40)
  const keys = Object.keys(body)
  const arrayKey = keys.find((k) => Array.isArray(body[k]))
  if (arrayKey) return `${arrayKey}=${body[arrayKey].length}`
  if (typeof body.ok === 'boolean') return `ok=${body.ok}`
  return keys.slice(0, 3).join(',')
}

async function walk(route: string, fn: () => Promise<Response>): Promise<void> {
  try {
    const res = await fn()
    let note = ''
    try {
      const body = await res.clone().json()
      note = res.ok ? summary(body) : JSON.stringify(body).slice(0, 130)
    } catch {
      note = 'body not json'
    }
    rows.push({ route, status: String(res.status), note })
  } catch (e) {
    rows.push({ route, status: 'THREW', note: String((e as Error)?.message ?? e).slice(0, 90) })
  }
}

describe('which routes a plain member can reach', () => {
  it('admits a member on every member-facing route and refuses only the two that are meant to refuse', async () => {
    const { workspace } = await (
      await H.workspaces.POST(ownerReq('workspaces', 'POST', { action: 'create', name: 'Walk' }))
    ).json()
    const workspaceId = workspace.id as string
    const created = await (
      await H.pages.POST(ownerReq(`pages?workspaceId=${workspaceId}`, 'POST', { title: 'Walked' }))
    ).json()
    const pageId = created.page.id as string

    const c = await (
      await H.comments.POST(
        ownerReq(`pages/${pageId}/comments?workspaceId=${workspaceId}`, 'POST', { body: 'seed' }),
        ctx({ id: pageId }),
      )
    ).json()
    const commentId = c?.comment?.id ?? c?.id ?? ''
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
    const threadId = t?.thread?.id ?? ''

    addPageWorkspaceMember({ workspaceId, principalId: MEMBER, role: 'editor' })
    memberCookie = issueMemberSession({ workspaceId, principalId: MEMBER }).token

    // The member's own comment, so editing "own" and editing "someone else's" are told apart.
    const mine = await (
      await H.comments.POST(
        memberReq(`pages/${pageId}/comments?workspaceId=${workspaceId}`, 'POST', { body: 'mine' }),
        ctx({ id: pageId }),
      )
    ).json()
    const myCommentId = mine?.comment?.id ?? mine?.id ?? ''

    const s = `workspaceId=${workspaceId}`
    const p = `pageId=${pageId}`
    const month = new Date().toISOString().slice(0, 7)

    await walk('GET pages/[id]', () =>
      H.page.GET(memberReq(`pages/${pageId}?${s}`), ctx({ id: pageId })),
    )
    await walk('GET pages/[id]/blocks', () =>
      H.blocks.GET(memberReq(`pages/${pageId}/blocks?${s}`), ctx({ id: pageId })),
    )
    await walk('GET pages/[id]/comments', () =>
      H.comments.GET(memberReq(`pages/${pageId}/comments?${s}`), ctx({ id: pageId })),
    )
    await walk('POST pages/[id]/comments', () =>
      H.comments.POST(
        memberReq(`pages/${pageId}/comments?${s}`, 'POST', { body: 'from member' }),
        ctx({ id: pageId }),
      ),
    )
    await walk('POST pages/[id]/threads', () =>
      H.threads.POST(
        memberReq(`pages/${pageId}/threads?${s}`, 'POST', {
          blockId: 'b2',
          startOffset: 0,
          endOffset: 2,
          quote: 'Tw',
        }),
        ctx({ id: pageId }),
      ),
    )
    await walk('POST threads/[threadId]/resolve', () =>
      H.threadResolve.POST(
        memberReq(`pages/${pageId}/threads/${threadId}/resolve?${s}`, 'POST', {}),
        ctx({ id: pageId, threadId }),
      ),
    )
    await walk('GET pages/[id]/suggestions', () =>
      H.suggestions.GET(memberReq(`pages/${pageId}/suggestions?${s}`), ctx({ id: pageId })),
    )
    await walk('GET pages/[id]/mentions', () =>
      H.mentions.GET(memberReq(`pages/${pageId}/mentions?${s}`), ctx({ id: pageId })),
    )
    await walk('GET pages/[id]/graph', () =>
      H.pageGraph.GET(memberReq(`pages/${pageId}/graph?${s}`), ctx({ id: pageId })),
    )
    await walk('GET pages/[id]/link-annotations', () =>
      H.linkAnn.GET(memberReq(`pages/${pageId}/link-annotations?${s}`), ctx({ id: pageId })),
    )
    await walk('GET pages/[id]/anchors', () =>
      H.anchors.GET(memberReq(`pages/${pageId}/anchors?${s}`), ctx({ id: pageId })),
    )
    await walk('GET pages/[id]/links', () =>
      H.pageLinks.GET(memberReq(`pages/${pageId}/links?${s}`), ctx({ id: pageId })),
    )
    await walk('GET pages/[id]/access-requests', () =>
      H.accessReq.GET(memberReq(`pages/${pageId}/access-requests?${s}`), ctx({ id: pageId })),
    )
    await walk('GET pages/[id]/guests', () =>
      H.guests.GET(memberReq(`pages/${pageId}/guests?${s}`), ctx({ id: pageId })),
    )
    await walk('GET comments/inbox', () => H.inbox.GET(memberReq(`comments/inbox?${s}`)))
    await walk('POST comments/inbox/read', () =>
      H.inboxRead.POST(memberReq(`comments/inbox/read?${s}`, 'POST', { all: true })),
    )
    await walk("PATCH comments/[id] (owner's)", () =>
      H.comment.PATCH(
        memberReq(`comments/${commentId}?${s}`, 'PATCH', { body: 'edited by member' }),
        ctx({ id: commentId }),
      ),
    )
    await walk('PATCH comments/[id] (own)', () =>
      H.comment.PATCH(
        memberReq(`comments/${myCommentId}?${s}`, 'PATCH', { body: 'edited own' }),
        ctx({ id: myCommentId }),
      ),
    )
    await walk('POST comments/[id]/hide', () =>
      H.hide.POST(
        memberReq(`comments/${commentId}/hide?${s}`, 'POST', { reason: 'spam' }),
        ctx({ id: commentId }),
      ),
    )
    await walk('POST comments/[id]/report', () =>
      H.report.POST(
        memberReq(`comments/${commentId}/report?${s}`, 'POST', { reason: 'spam' }),
        ctx({ id: commentId }),
      ),
    )
    await walk('POST graph/query', () =>
      H.graphQuery.POST(memberReq(`graph/query?${s}`, 'POST', { filter: {} })),
    )
    await walk('GET graph/local', () =>
      H.graphLocal.GET(memberReq(`graph/local?${s}&noteId=${pageId}`)),
    )
    await walk('GET graph/filters', () => H.graphFilters.GET(memberReq(`graph/filters?${s}`)))
    await walk('GET graph/presets', () => H.graphPresets.GET(memberReq(`graph/presets?${s}`)))
    await walk('GET graph/history/stats', () =>
      H.graphStats.GET(memberReq(`graph/history/stats?${s}`)),
    )
    await walk('GET note-search', () => H.noteSearch.GET(memberReq(`note-search?${s}&q=walk`)))
    await walk('GET note-tags', () => H.noteTags.GET(memberReq(`note-tags?${s}`)))
    await walk('GET note-properties', () => H.noteProps.GET(memberReq(`note-properties?${s}`)))
    await walk('GET note-templates', () => H.noteTemplates.GET(memberReq(`note-templates?${s}`)))
    await walk('GET bookmarks', () => H.bookmarks.GET(memberReq(`bookmarks?${s}`)))
    await walk('GET collab/presence', () => H.presence.GET(memberReq(`collab/presence?${s}&${p}`)))
    await walk('GET collab/ops', () => H.ops.GET(memberReq(`collab/ops?${s}&${p}`)))
    await walk('GET links/query', () => H.linksQuery.GET(memberReq(`links/query?${s}&${p}`)))
    await walk('GET links/health', () => H.linksHealth.GET(memberReq(`links/health?${s}`)))
    await walk('GET links/common', () =>
      H.linksCommon.GET(memberReq(`links/common?${s}&a=${pageId}&b=${pageId}`)),
    )
    await walk('GET links/ambiguous', () => H.linksAmbiguous.GET(memberReq(`links/ambiguous?${s}`)))
    await walk('GET pages/daily', () => H.daily.GET(memberReq(`pages/daily?${s}&month=${month}`)))
    await walk('GET periodic-notes', () =>
      H.periodic.GET(memberReq(`periodic-notes?${s}&kind=weekly`)),
    )
    await walk('GET pages/graph', () => H.pagesGraph.GET(memberReq(`pages/graph?${s}`)))
    await walk('GET pages/graph/bridges', () =>
      H.graphBridges.GET(memberReq(`pages/graph/bridges?${s}`)),
    )
    await walk('GET pages/learning-path', () =>
      H.learningPath.GET(memberReq(`pages/learning-path?${s}`)),
    )
    await walk('GET pages/graph/broken-links', () =>
      H.pgBroken.GET(memberReq(`pages/graph/broken-links?${s}`)),
    )
    await walk('GET pages/graph/common', () =>
      H.pgCommon.GET(memberReq(`pages/graph/common?${s}&from=${pageId}&to=${pageId}`)),
    )
    await walk('GET pages/graph/insights', () =>
      H.pgInsights.GET(memberReq(`pages/graph/insights?${s}`)),
    )
    await walk('GET pages/graph/metrics', () =>
      H.pgMetrics.GET(memberReq(`pages/graph/metrics?${s}`)),
    )
    await walk('GET pages/graph/orphans', () =>
      H.pgOrphans.GET(memberReq(`pages/graph/orphans?${s}`)),
    )
    await walk('GET pages/graph/pairs', () => H.pgPairs.GET(memberReq(`pages/graph/pairs?${s}`)))
    await walk('GET pages/graph/syntheses', () =>
      H.pgSyntheses.GET(memberReq(`pages/graph/syntheses?${s}`)),
    )
    await walk('GET pages/learning-path/bottlenecks', () =>
      H.bottlenecks.GET(memberReq(`pages/learning-path/bottlenecks?${s}`)),
    )
    await walk('GET links/stats', () => H.linksStats.GET(memberReq(`links/stats?${s}&${p}`)))
    await walk('GET links/stats/vault', () =>
      H.linksStatsVault.GET(memberReq(`links/stats/vault?${s}`)),
    )
    await walk('GET pages/daily/template', () =>
      H.dailyTemplate.GET(memberReq(`pages/daily/template?${s}`)),
    )
    await walk('GET periodic-notes/template', () =>
      H.periodicTemplate.GET(memberReq(`periodic-notes/template?${s}&kind=weekly`)),
    )
    await walk('POST mentions/ignore', () =>
      H.mentionsIgnore.POST(
        memberReq(`mentions/ignore?${s}`, 'POST', {
          sourcePageId: pageId,
          targetPageId: pageId,
          scope: 'target',
        }),
      ),
    )
    await walk('POST ai/ask', () =>
      H.aiAsk.POST(
        memberReq(`ai/ask?${s}`, 'POST', {
          workspaceId,
          pages: [{ pageId, title: 'Walked' }],
          question: 'what is here',
        }),
      ),
    )

    const lines = rows.map((r) => `${r.status.padEnd(6)} ${r.route.padEnd(32)} ${r.note}`)
    console.log(`\n=== LH-AUTH MEMBER WALK ===\n${lines.join('\n')}\n=== end ===\n`)

    // A route that answers 5xx or throws is a guard that let the request through to code that
    // assumed an owner. That is the failure this test exists to catch, so it is asserted first.
    expect(rows.filter((r) => r.status === 'THREW' || r.status.startsWith('5'))).toEqual([])

    // The two refusals that are meant to happen: a member editing someone else's comment, and a
    // member hiding one. Everything else is admitted by a page role, so a 403 there is a defect.
    const refusals: Record<string, number> = {
      "PATCH comments/[id] (owner's)": 403,
      'POST comments/[id]/hide': 403,
    }
    for (const row of rows) {
      const expected = refusals[row.route]
      if (expected !== undefined) {
        expect({ route: row.route, status: Number(row.status) }).toEqual({
          route: row.route,
          status: expected,
        })
      } else if (row.route === 'POST ai/ask') {
        // The guard admits the member and the handler stops at provider setup, not at auth: a 400
        // carrying needsSetup is the measurement that the request reached the handler body.
        expect({ route: row.route, status: Number(row.status) }).toEqual({
          route: row.route,
          status: 400,
        })
        expect(row.note).toContain('needsSetup')
      } else {
        expect({ route: row.route, status: Number(row.status) }).toEqual({
          route: row.route,
          status: expect.any(Number),
        })
        expect(Number(row.status)).toBeGreaterThanOrEqual(200)
        expect(Number(row.status)).toBeLessThan(300)
      }
    }

    // Named regressions, so a future green does not depend on the loop above staying right.
    const byRoute = new Map(rows.map((r) => [r.route, r.status]))
    expect(byRoute.get('GET bookmarks')).toBe('200') // 403 not_owner before #1676
    expect(byRoute.get('PATCH comments/[id] (own)')).toBe('200')
    expect(byRoute.get('POST pages/[id]/comments')).toBe('201')
    expect(rows.length).toBe(55)
  })
})
