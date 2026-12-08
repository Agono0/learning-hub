/**
 * /api/pages/[id]/copy — copying out of a page (spec 09 COL-431).
 *
 * POST { scope: 'snippet' | 'page', title?, author?, snippet?, version?, locale? }
 *   -> 200 { ok, text, attribution, messageKey }
 *   -> 403 { ok: false, messageId }  not readable, or an owner turned copying off
 *   -> 404 { ok: false, messageId }  the page is gone, or was deleted in the last day
 *   -> 409 { ok: false, messageId }  the caller asked for an older version
 *
 * The rules live in `@learning-hub/core/search/copy` and are tested there without a database. This
 * route only gathers the evidence: the caller's role on the page from `pageAccessFor` (the one place
 * that question is answered), the page's no-copy mark, whether it is in its first day in the trash,
 * and the current version from the history rows.
 */
import { z } from 'zod'
import { pageAccessFor } from '@learning-hub/db/repos/page-access'
import { listStoredPageHistory } from '@learning-hub/db/repos/page-history'
import * as pageNoCopyRepo from '@learning-hub/db/repos/page-no-copy'
import { roleRank } from '@learning-hub/core/access'
import { createAppTranslator } from '@/lib/app-translator'
import { copySearchResult } from '@learning-hub/core/search/copy'
import { ApiError, readJson, withRoute } from '@/lib/api'
import { requirePrincipal } from '@/lib/auth'
import { pageAction, pageScope, routeId, scopedPage, type IdContext } from '../../_collab'

export const access = {
  public: false,
  scope: 'workspace-member',
  capability: 'content.edit',
} as const

const DAY_MS = 24 * 60 * 60 * 1000

const schema = z
  .object({
    scope: z.enum(['snippet', 'page']),
    title: z.string().max(500).optional(),
    author: z.string().max(200).optional(),
    snippet: z.string().max(4000).optional(),
    /** The version the caller believes it is copying. Omitted means the current one. */
    version: z.number().int().nonnegative().optional(),
    locale: z.string().max(20).optional(),
  })
  .strict()

function localeFor(req: Request, asked?: string): string {
  if (asked) return asked
  const header = req.headers.get('accept-language') ?? ''
  return header.split(',')[0]?.trim() || 'en'
}

export const POST = withRoute(async (req: Request, ctx: IdContext) => {
  const pageId = await routeId(ctx)
  const workspaceId = pageScope(req, 'content.edit')
  const principal = requirePrincipal(req)
  const body = await readJson(req, schema)
  const t = createAppTranslator(localeFor(req, body.locale), 'latn').t

  return pageAction(() => {
    const { page, markdown } = scopedPage(pageId, workspaceId)
    const role = pageAccessFor({ pageId, workspaceId, principalId: principal.actorId })
    // A resolver error is no access, never a guess.
    if (typeof role === 'string')
      throw new ApiError(409, 'This page is nested too deeply to resolve access')

    const currentVersion =
      listStoredPageHistory(pageId, workspaceId, undefined, { limit: 1 }).versions[0]?.version ?? 0
    const deletedWithinADay =
      page.deletedAt !== null && Date.now() - Number(page.deletedAt) < DAY_MS

    const out = copySearchResult(
      {
        scope: body.scope,
        title: body.title?.trim() || page.title,
        author: body.author ?? '',
        workspaceName: '',
        snippet: body.snippet,
        pageText: markdown,
        version: body.version,
      },
      {
        // Read access is the viewer rung or wider; a viewer is the view-only guest whose copy
        // carries the workspace line.
        canRead: role.role !== null && roleRank(role.role) >= roleRank('viewer'),
        viewOnly: role.role === 'viewer',
        noCopy: pageNoCopyRepo.isPageNoCopy(pageId),
        pageExists: true,
        deletedWithinADay,
        currentVersion,
      },
    )

    if (!out.ok) {
      const status = out.reason === 'gone' ? 404 : out.reason === 'not-current' ? 409 : 403
      throw new ApiError(status, 'Copy refused', { messageId: out.messageKey })
    }
    return Response.json({
      ok: true,
      text: out.text,
      attribution: out.attribution,
      messageKey: out.messageKey,
      message: t(out.messageKey),
    })
  })
})
