import { z } from 'zod'
import { restoreStoredPageVersion } from '@learning-hub/db/repos/pages'
import * as collabNotificationRoutesRepo from '@learning-hub/db/repos/collab-notification-routes'
import { readJson, withRoute } from '@/lib/api'
import { requirePrincipal } from '@/lib/auth'
import { ApiError } from '@/lib/api'
import { pageScope } from '../../../../route'
import { pageCompany } from '../../../../_history-company'
import { historyAction, parseVersion } from '../../route'

export const access = {
  public: false,
  scope: 'workspace-member',
  capability: 'content.edit',
} as const

/** No body restores the whole page; `blockIds` restores only those blocks and their descendants. */
const body = z
  .object({
    blockIds: z.array(z.string().min(1).max(64)).min(1).max(200).optional(),
    /** HIS-021 rule 7: what the restorer chose when other people are on the page. */
    company: z.enum(['wait', 'notify']).optional(),
  })
  .strict()

export const POST = withRoute(
  async (req: Request, ctx: { params: Promise<{ id: string; version: string }> }) => {
    const principal = requirePrincipal(req, {
      workspaceId: new URL(req.url).searchParams.get('workspaceId') ?? undefined,
    })
    const { id, version } = await ctx.params
    // Optional body: read through the size-capped helper when one was declared. The
    // content-length header is not set by every client, so a JSON content-type also counts.
    const declared = Number(req.headers.get('content-length') ?? 0)
    const json = (req.headers.get('content-type') ?? '').includes('application/json')
    const parsed: z.infer<typeof body> = declared > 0 || json ? await readJson(req, body) : {}
    return historyAction(() => {
      const scope = pageScope(req, 'content.edit')
      // HIS-021 rule 7: with people on the page a restore asks first. Waiting means they have left
      // by now; only an explicit `notify` restores while they are still there, and tells them.
      const company = pageCompany(id, principal.actorId)
      if (company.needsPrompt && parsed.company !== 'notify')
        throw new ApiError(409, 'Other people are on this page', undefined, 'page_has_company')
      const restored = restoreStoredPageVersion(
        id,
        scope,
        parseVersion(version),
        undefined,
        parsed.blockIds ? { blockIds: parsed.blockIds } : {},
      )
      if (company.needsPrompt)
        for (const recipientId of company.others)
          collabNotificationRoutesRepo.routeAndLogCollabEvent({
            eventClass: 'page-update',
            target: { kind: 'page', id },
            recipientId,
            selfCaused: false,
            hasAccess: true,
            title: 'An earlier version of this page was restored',
            body: `Version ${restored.version} was restored while you were on the page.`,
            actionUrl: `/pages/${id}`,
          })
      return Response.json({ ...restored, notified: company.needsPrompt ? company.others : [] })
    })
  },
)
