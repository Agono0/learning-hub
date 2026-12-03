/**
 * One read of the workspace list for the whole billing page.
 *
 * Every billing section needs the workspace it acts on, and each one used to resolve it itself, so a
 * page load asked /api/admin/workspaces once per section - fourteen identical GETs on one mount. The
 * read is the same for all of them, so it is made once here and shared: the first caller starts the
 * request, everyone else waits on the same promise, and a failure is remembered for the same short
 * while rather than retried by each section in turn.
 *
 * This is deliberately not a cache with an expiry policy. The page mount is the unit of work: a fresh
 * mount after a reload reads again.
 */
import { apiGet } from '@/lib/transport'

let pending: Promise<{ workspaceId: string; error: string | null }> | null = null

export function readBillingWorkspace(): Promise<{ workspaceId: string; error: string | null }> {
  if (pending === null) {
    pending = apiGet<{ workspaces?: { id: string }[] }>('/api/admin/workspaces')
      .then((body) => ({ workspaceId: body.workspaces?.[0]?.id ?? '', error: null }))
      .catch((err: Error) => ({ workspaceId: '', error: err.message }))
  }
  return pending
}

/** Forget the shared read, so the next mount asks again (a reload, or a test between cases). */
export function resetBillingWorkspaceRead(): void {
  pending = null
}
