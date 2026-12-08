/**
 * The workspace a reading request acts in, for reads and for writes alike.
 *
 * Every handler that reads or writes a source resolves it here, once, and hands the same value to
 * the db functions, which take it as a required argument. That is what keeps the two sides from
 * drifting: there is no call that reads a source without naming the workspace it read it in.
 *
 * The rule is the exam rule (`examWorkspace` in exam-profiles/_shared.ts): a pinned principal gets
 * its pin, the unpinned install owner acts in the install's own rows, which answer `null` rather
 * than a workspace name (#8304), and anyone else is refused. `null` is the one spelling of "no
 * workspace", so a row written from here no longer carries `'local'` and no filter has to know two.
 * A key or session pinned to a tenant workspace reads and writes the pin and no longer sees the
 * install's own sources, as for exam rows.
 *
 * Every reading table this value reaches is nullable as of 816, and the filters ask
 * `installScopeMatches`, so `null` writes cleanly and reads the install's rows under either spelling
 * until 810 has removed the other one.
 */
import type { Principal } from '@learning-hub/core/auth/index'
import { ApiError } from '@/lib/api'

export function sourcesWorkspace(principal: Principal): string | null {
  if (principal.workspaceId) return principal.workspaceId
  if (principal.isOwner) return null
  throw new ApiError(403, 'Not allowed', undefined, 'wrong_workspace')
}
