import { z } from 'zod'
import { getPeriodicTemplate, savePeriodicTemplate } from '@learning-hub/db/repos/note-system'
import { MAX_TEMPLATE_LENGTH } from '@learning-hub/core/pages/index'
import { NOTE_TEMPLATE_VARIABLES, PERIODIC_KINDS } from '@learning-hub/core/note-system/index'
import { ApiError, readJson, withRoute } from '@/lib/api'
import { requirePrincipal } from '@/lib/auth'
import { pageAction, pageScope } from '../../pages/route'

export const access = {
  public: false,
  scope: 'workspace-member',
  capability: 'content.edit',
} as const

/**
 * /api/periodic-notes/template (workspace scoped)
 * GET ?kind=weekly          the template body of that kind and the variables a template can use
 * PUT { kind, markdown }    create or edit the template page of that kind
 * Editing a template never rewrites notes that already exist.
 */
export const GET = withRoute(async (req: Request) =>
  pageAction(() => {
    requirePrincipal(req, { allowMember: true })
    const kind = z.enum(PERIODIC_KINDS).safeParse(new URL(req.url).searchParams.get('kind'))
    if (!kind.success) throw new ApiError(400, 'kind must be weekly, monthly, quarterly or yearly')
    return Response.json({
      template: getPeriodicTemplate(pageScope(req, 'content.edit'), kind.data),
      variables: NOTE_TEMPLATE_VARIABLES,
    })
  }),
)
export const PUT = withRoute(async (req: Request) => {
  requirePrincipal(req, { allowMember: true })
  const body = await readJson(
    req,
    z
      .object({ kind: z.enum(PERIODIC_KINDS), markdown: z.string().max(MAX_TEMPLATE_LENGTH) })
      .strict(),
  )
  return pageAction(() =>
    Response.json(savePeriodicTemplate(pageScope(req, 'content.edit'), body.kind, body.markdown)),
  )
})
