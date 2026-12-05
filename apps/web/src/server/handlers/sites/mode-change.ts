/**
 * The one way a site's mode changes (SIT-002), shared by PATCH /api/sites/:id and
 * PATCH /api/sites/:id/mode so the two cannot drift.
 *
 * The write and its audit row commit together in the repo. The event goes out after the commit and
 * is best effort, like every other site event; it never carries the editor list.
 */
import * as sitesRepo from '@learning-hub/db/repos/sites'
import {
  SiteError,
  modeChangedEventData,
  switchingToViewWarns,
  type SiteMode,
} from '@learning-hub/core/sites'
import type { requirePrincipal } from '@/lib/auth'
import { emitSiteEvent } from './events'

export function changeSiteMode(input: {
  req: Request
  principal: ReturnType<typeof requirePrincipal>
  siteId: string
  workspaceId: string
  currentMode: SiteMode
  mode: SiteMode
  /** The owner saw the warning that an unsaved visitor edit is lost (rule 5). */
  confirmSwitchToView: boolean
}): { changed: boolean } {
  // Rule 5: the switch from edit to view stops writes at once, so the server asks for the
  // confirmation itself instead of trusting that a screen showed it.
  if (switchingToViewWarns(input.currentMode, input.mode) && !input.confirmSwitchToView)
    throw new SiteError(
      'confirm_required',
      'Switching from edit to view stops saving at once. Confirm to continue.',
    )
  const result = sitesRepo.setSiteMode(input.siteId, input.mode, input.principal.actorId)
  if (result.changed)
    void emitSiteEvent(
      'site.mode.changed',
      input.workspaceId,
      modeChangedEventData(input.siteId, result.previous, input.mode),
      [new URL(input.req.url).hostname],
    )
  return { changed: result.changed }
}
