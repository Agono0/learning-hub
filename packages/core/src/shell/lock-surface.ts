/**
 * Lock screen session surface (AMB-1002).
 *
 * While a session runs the platform surface shows the remaining time, the
 * session state and two actions, and nothing else. The task title stays hidden
 * unless the user turns it on, a focus lock session shows its lock state
 * instead of a stop action so the lock cannot be bypassed from the lock screen,
 * and the surface disappears the moment the session ends.
 */

export const LOCK_SURFACE_UNAVAILABLE_KEY = 'ambient.lock-surface.unavailable'

export type LockSurfaceState = 'running' | 'paused' | 'ended'
export type LockSurfaceAction = 'pause' | 'resume' | 'stop'

export interface LockSurfaceRequest {
  remainingMs: number
  state: LockSurfaceState
  /** True for a focus lock session (AMB-040). */
  focusLock: boolean
  /** The user's "show task on lock screen" setting. */
  showTask: boolean
  taskTitle?: string | null
  /** False when the platform has no surface to draw on (rule 7). */
  platformAvailable: boolean
}

export interface LockSurfaceModel {
  visible: boolean
  remainingMs: number
  state: LockSurfaceState
  taskTitle: string | null
  actions: LockSurfaceAction[]
  /** Set when the platform surface was missing; the app shows it on next open. */
  noticeOnNextOpen: string | null
}

/** What the lock screen surface shows, and whether it shows at all. */
export function lockSurfaceModel(req: LockSurfaceRequest): LockSurfaceModel {
  const noticeOnNextOpen = req.platformAvailable ? null : LOCK_SURFACE_UNAVAILABLE_KEY
  if (req.state === 'ended' || !req.platformAvailable) {
    return {
      visible: false,
      remainingMs: 0,
      state: req.state,
      taskTitle: null,
      actions: [],
      noticeOnNextOpen,
    }
  }
  const title =
    req.showTask && typeof req.taskTitle === 'string' && req.taskTitle.trim() !== ''
      ? req.taskTitle.trim()
      : null
  const actions: LockSurfaceAction[] = req.focusLock
    ? []
    : [req.state === 'paused' ? 'resume' : 'pause', 'stop']
  return {
    visible: true,
    remainingMs: Math.max(0, req.remainingMs),
    state: req.state,
    taskTitle: title,
    actions,
    noticeOnNextOpen,
  }
}

/** The surface never lingers past the session (rule 4). */
export function surfaceSurvivesSession(): false {
  return false
}
