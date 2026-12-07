/**
 * The install's own rows: content with no workspace column at all, such as the capture inbox
 * (`quick_captures`) or a deck written before decks carried a workspace.
 *
 * Nothing in a request names a workspace for these rows, so `holdKeyToItsWorkspace` has nothing to
 * compare a pin against and the row's own table cannot answer "may this caller touch it" (#3305).
 * A key always carries a pin, and a pin names a workspace that cannot own a row with no workspace,
 * so only a session may act on them.
 */
import { ApiError } from '@/lib/api'
import type { Principal } from '@/lib/auth'

export function requireInstallRowSessionOnly(principal: Principal, what = 'row'): void {
  if (principal.workspaceId === null) return
  throw new ApiError(
    403,
    `That ${what} is not in this workspace`,
    undefined,
    what === 'capture' ? 'capture_not_in_workspace' : 'row_not_in_workspace',
  )
}
