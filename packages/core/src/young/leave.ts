/**
 * Turning young members mode off (COL-905). Needs a confirm, deletes nothing, tells members once.
 */
import type { WorkspaceYoungState } from './mode'
import { YOUNG_MODE_DEFAULTS } from './defaults'

export interface LeaveResult {
  ok: true
  next: WorkspaceYoungState
  /** Plain-word list of what becomes allowed again. */
  becomesAllowed: string[]
  /** Settings the mode had changed are restored only if the owner chose it. */
  restoredSettings: Record<string, string | boolean>
  /** Nothing is deleted by leaving the mode. */
  deletedCount: 0
  logEntry: { action: 'young_mode.off'; actorId: string; at: number }
}

export function leaveYoungMode(input: {
  actorId: string
  actorRole: string
  confirmed: boolean
  restoreSettings: boolean
  current: WorkspaceYoungState
  now: number
}): { ok: false; reason: 'owner_only' | 'confirm_required' } | LeaveResult {
  if (input.actorRole !== 'owner') return { ok: false, reason: 'owner_only' }
  if (!input.confirmed) return { ok: false, reason: 'confirm_required' }
  const becomesAllowed = Object.keys(YOUNG_MODE_DEFAULTS)
  const restoredSettings: Record<string, string | boolean> = {}
  if (input.restoreSettings) {
    for (const key of becomesAllowed) {
      restoredSettings[key] = String((YOUNG_MODE_DEFAULTS as Record<string, unknown>)[key])
    }
  }
  return {
    ok: true,
    next: { youngMode: false, supervisorId: input.current.supervisorId },
    becomesAllowed,
    restoredSettings,
    deletedCount: 0,
    logEntry: { action: 'young_mode.off', actorId: input.actorId, at: input.now },
  }
}

/** Members are told once, when the mode is switched off. */
export function memberNoticeOnce(state: { told: boolean }): { notify: boolean; state: { told: boolean } } {
  if (state.told) return { notify: false, state }
  return { notify: true, state: { told: true } }
}
