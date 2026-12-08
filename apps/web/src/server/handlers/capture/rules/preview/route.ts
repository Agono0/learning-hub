/**
 * /api/capture/rules/preview (spec 17.25, RLS-001 rule 5; migration 230).
 *
 * GET ?stopOnFirstMatch=<0|1> -> { preview: [{ ruleId, captureIndexes }], captures }: a dry run of
 * the current rules over the newest {@link RULES_PREVIEW_CAPTURES} inbox captures (rule 5). The
 * captures come back with their indexes so the page can show what each rule would touch. Nothing is
 * written. The `stopOnFirstMatch` choice (rule 4) rides the query because the setting is device-local
 * today; the automatic run on capture creation uses the server default (all matching rules apply).
 */
import { listQuickCaptures } from '@learning-hub/db/repos/power-tools'
import * as captureRulesRepo from '@learning-hub/db/repos/capture-rules'
import { previewRules, RULES_PREVIEW_CAPTURES } from '@learning-hub/core/capture/rules'
import { withRoute } from '@/lib/api'
import { requirePrincipal } from '@/lib/auth'

export const access = { public: false, scope: 'actor', capability: 'capture.rules' } as const

export const GET = withRoute(async (req: Request) => {
  const principal = requirePrincipal(req, { capability: 'capture.rules' })
  const stop = new URL(req.url).searchParams.get('stopOnFirstMatch') === '1'
  const rules = captureRulesRepo.listRules()
  const rows = listQuickCaptures(RULES_PREVIEW_CAPTURES, true, {
    actorId: principal.actorId,
    isOwner: principal.isOwner,
  })
  const captures = rows.map((r) => ({
    text: r.text,
    sourceTitle: r.sourceTitle,
    sourceUrl: r.sourceUrl,
    tags: r.tags ?? [],
  }))
  const preview = previewRules(rules, captures, { stopOnFirstMatch: stop })
  return Response.json({
    preview,
    captures: rows.map((r, index) => ({
      index,
      id: r.id,
      text: r.text.slice(0, 120),
      sourceTitle: r.sourceTitle,
    })),
  })
})
