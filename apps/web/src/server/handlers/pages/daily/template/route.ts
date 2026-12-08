import { z } from 'zod'
import { getDailyTemplate, saveDailyTemplate } from '@learning-hub/db/repos/daily-notes'
import { MAX_TEMPLATE_LENGTH, TEMPLATE_VARIABLE_NAMES } from '@learning-hub/core/pages/index'
import { readJson, withRoute } from '@/lib/api'
import { requirePrincipal } from '@/lib/auth'
import { pageAction, pageScope } from '../../route'

export const access = {
  public: false,
  scope: 'workspace-member',
  capability: 'content.edit',
} as const

/**
 * /api/pages/daily/template
 * GET  the template body and the four variable names it can use
 * PUT { markdown }  create or edit the single daily template page
 * Editing the template never rewrites notes that already exist.
 */
export const GET = withRoute(async (req: Request) => {
  requirePrincipal(req, { allowMember: true })
  return pageAction(() =>
    Response.json({
      template: getDailyTemplate(pageScope(req, 'content.edit')),
      variables: TEMPLATE_VARIABLE_NAMES,
    }),
  )
})
export const PUT = withRoute(async (req: Request) => {
  requirePrincipal(req, { allowMember: true })
  const body = await readJson(
    req,
    z.object({ markdown: z.string().max(MAX_TEMPLATE_LENGTH) }).strict(),
  )
  return pageAction(() =>
    Response.json(saveDailyTemplate(pageScope(req, 'content.edit'), body.markdown)),
  )
})
