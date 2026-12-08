/** GET /api/vault/runs?workspaceId=... : vault imports of this workspace, newest first. */
import { listVaultImportRuns } from '@learning-hub/db/repos/vault'
import { withRoute } from '@/lib/api'
import { pageAction, pageScope } from '../../pages/route'

export const access = {
  public: false,
  scope: 'workspace-member',
  capability: 'content.read',
} as const

export const GET = withRoute(async (req: Request) =>
  pageAction(() => Response.json({ runs: listVaultImportRuns(pageScope(req, 'content.read')) })),
)
