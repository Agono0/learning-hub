/**
 * /api/pages/[id]/external-links — the page's external links and their checks (spec 05 KNW-510,
 * KNW-511).
 *
 * GET  the addresses the page carries, each with the core's decision (allowed, refusal reason),
 *      the stored check state when there is one, whether it is due (14 days) and whether it shows
 *      a badge.
 * POST { urls? }  run the checks that are due, within the rate limits. A refused address is never
 *      fetched; a fresh one is never re-fetched. HEAD first, a capped GET only when HEAD is
 *      refused, no cookies, and nothing identifying beyond the fixed product header.
 *
 * The decisions are all in core `links/external-check.ts`; this route extracts the addresses,
 * performs exactly the request the core planned, and records the outcome.
 */
import { z } from 'zod'
import { getDb } from '@learning-hub/db/client'
import { readStoredPageBlocks } from '@learning-hub/db/repos/page-body'
import {
  getExternalLinkChecks,
  recordExternalLinkCheck,
  recentExternalCheckTickets,
} from '@learning-hub/db/repos/external-link-checks'
import { toPlainText } from '@learning-hub/core/blocks/text'
import {
  checkHeaders,
  decideUrl,
  dueForCheck,
  displayHost,
  linkStateLabelKey,
  mayStartCheck,
  nextRequest,
  redirectCrossesHost,
  showsBadge,
  type LinkState,
} from '@learning-hub/core/links/external-check'
import { readJson, withRoute } from '@/lib/api'
import { requirePrincipal } from '@/lib/auth'
import { pageAction, pageScope, routeId, scopedPage, type IdContext } from '../../_collab'

export const access = {
  public: false,
  scope: 'workspace-member',
  capability: 'content.read',
} as const

/** The network the route talks to, swappable in tests so no test ever leaves the process. */
type FetchImpl = (
  url: string,
  init: { method: string; headers: Record<string, string>; signal: AbortSignal },
) => Promise<{ status: number; url: string }>
let fetchImpl: FetchImpl | null = null
export function setExternalLinkFetchForTests(impl: FetchImpl | null): void {
  fetchImpl = impl
}

/** http(s) addresses written in the page's live blocks, normalized and de-duplicated. */
export function pageExternalUrls(workspaceId: string, pageId: string): string[] {
  const seen = new Set<string>()
  for (const block of readStoredPageBlocks(getDb(), pageId)) {
    if (block.deletedAt !== null) continue
    const text = toPlainText(block.text)
    for (const match of text.matchAll(/https?:\/\/[^\s)\]>"']+/g)) {
      const decision = decideUrl(match[0])
      seen.add(decision.allowed ? decision.url : match[0])
    }
  }
  return [...seen]
}

async function runOneCheck(
  workspaceId: string,
  raw: string,
  now: number,
): Promise<{
  url: string
  outcome: 'refused' | 'checked' | 'skipped'
  state?: LinkState
  reason?: string | null
}> {
  const decision = decideUrl(raw)
  if (!decision.allowed) return { url: raw, outcome: 'refused', reason: decision.reason }
  const stored = getExternalLinkChecks(workspaceId, [decision.url]).get(decision.url)
  if (!dueForCheck(stored?.checkedAt ?? null, now)) return { url: decision.url, outcome: 'skipped' }
  const tickets = recentExternalCheckTickets(workspaceId, now - 1000)
  const may = mayStartCheck(tickets, decision.host, now)
  if (!may.allowed) return { url: decision.url, outcome: 'skipped', reason: may.reason }
  const fetcher = fetchImpl ?? (globalThis.fetch as unknown as FetchImpl)
  let state: LinkState = 'error'
  let finalUrl: string | null = null
  let plan = nextRequest('none')
  try {
    while (plan) {
      const controller = new AbortController()
      const timer = setTimeout(() => controller.abort(), plan.timeoutMs)
      let status: number
      let responseUrl: string
      try {
        const res = await fetcher(decision.url, {
          method: plan.method,
          headers: checkHeaders(),
          signal: controller.signal,
        })
        status = res.status
        responseUrl = res.url
      } finally {
        clearTimeout(timer)
      }
      if (plan.method === 'HEAD' && (status === 405 || status === 501)) {
        // HEAD refused: the core's rule 3 falls back to a capped GET, once.
        plan = nextRequest('refused')
        continue
      }
      finalUrl = responseUrl && responseUrl !== decision.url ? responseUrl : null
      state =
        status >= 200 && status < 300
          ? finalUrl
            ? 'redirect'
            : 'ok'
          : status === 404
            ? 'not found'
            : status === 401 || status === 403
              ? 'blocked'
              : 'error'
      plan = null
    }
  } catch (error) {
    state = error instanceof Error && error.name === 'AbortError' ? 'timeout' : 'error'
  }
  recordExternalLinkCheck(workspaceId, {
    url: decision.url,
    host: decision.host,
    state,
    finalUrl,
    checkedAt: now,
  })
  return { url: decision.url, outcome: 'checked', state }
}

export const GET = withRoute(async (req: Request, ctx: IdContext) => {
  requirePrincipal(req, { allowMember: true })
  const pageId = await routeId(ctx)
  return pageAction(() => {
    const workspaceId = pageScope(req, 'content.read')
    scopedPage(pageId, workspaceId)
    const now = Date.now()
    const urls = pageExternalUrls(workspaceId, pageId)
    const stored = getExternalLinkChecks(
      workspaceId,
      urls.map((u) => decideUrl(u).url || u),
    )
    return Response.json({
      links: urls.map((raw) => {
        const decision = decideUrl(raw)
        const check = stored.get(decision.url)
        const state = check?.state ?? null
        return {
          url: decision.allowed ? decision.url : raw,
          display: decision.allowed ? displayHost(decision.url) : raw,
          allowed: decision.allowed,
          refusal: decision.reason,
          state,
          stateLabelKey: state === null ? null : linkStateLabelKey(state),
          badge: state === null ? false : showsBadge(state),
          crossHostRedirect:
            check?.finalUrl != null && redirectCrossesHost(decision.url, check.finalUrl),
          checkedAt: check?.checkedAt ?? null,
          due: decision.allowed && dueForCheck(check?.checkedAt ?? null, now),
        }
      }),
    })
  })
})

const postSchema = z.object({ urls: z.array(z.string().max(2048)).max(100).optional() }).strict()

export const POST = withRoute(async (req: Request, ctx: IdContext) => {
  requirePrincipal(req, { allowMember: true })
  const pageId = await routeId(ctx)
  const body = await readJson(req, postSchema)
  const workspaceId = pageScope(req, 'content.read')
  scopedPage(pageId, workspaceId)
  const known = pageExternalUrls(workspaceId, pageId)
  const targets = body.urls ?? known
  const allowed = new Set(known)
  const now = Date.now()
  const results = []
  for (const raw of targets) {
    // A check runs only on an address this page actually carries: the route never becomes a
    // general fetch proxy for whatever a caller posts.
    if (!allowed.has(raw)) {
      results.push({ url: raw, outcome: 'not-on-page' })
      continue
    }
    results.push(await runOneCheck(workspaceId, raw, now))
  }
  return Response.json({ results })
})
