/**
 * Learning HUB — In-app distraction budget (OBS-005).
 *
 * A screen may show one banner, one toast at a time and badges only when they
 * carry a count. This layer is about *in-app chrome*; whether an OS
 * notification may fire at all stays with `notification-center/`, which owns
 * quiet hours, Do-Not-Disturb and the daily cap. Splitting them keeps one
 * question per layer: "may this buzz the phone?" is the center's, "may this
 * sit on the screen?" is this one's.
 *
 * Focus mode outranks everything (rule 4): while it is on, every request is
 * suppressed with a reason, and the reason is returned rather than dropped so
 * the UI can say what it hid instead of silently swallowing it.
 *
 * The plan is a pure function of the requests, so a test can pin the budget
 * without a browser, and the order is deterministic: higher priority first,
 * then the order the caller asked for.
 */
export const MAX_BANNERS_PER_SCREEN = 1
export const MAX_TOASTS_VISIBLE = 1
export const MAX_TOASTS_QUEUED = 3

export type SurfaceKind = 'banner' | 'toast' | 'badge'

export type SuppressReason =
  | 'focus-mode'
  | 'banner-limit'
  | 'toast-queue-full'
  | 'badge-without-count'

export interface SurfaceRequest {
  /** Stable id, used to report what was suppressed. */
  id: string
  kind: SurfaceKind
  /** Catalog key for the words shown, never a literal (I18N-001). */
  messageKey?: string
  /** Required for a badge: the number it stands for. */
  count?: number
  /** Higher wins when the budget cannot take everything. Default 0. */
  priority?: number
}

export interface SuppressedSurface {
  id: string
  reason: SuppressReason
}

export interface BadgePlan {
  id: string
  count: number
}

export interface SurfacePlan {
  banner: SurfaceRequest | null
  toasts: SurfaceRequest[]
  /** Toasts waiting for the visible one to clear. */
  queued: SurfaceRequest[]
  badges: BadgePlan[]
  suppressed: SuppressedSurface[]
}

/**
 * Turns everything a screen asked to show into what it may actually show.
 * Badges are reduced to their count (rule 3): a badge with no count, or with
 * zero, is not a badge and is suppressed rather than rendered as a bare dot.
 */
export function planSurfaces(
  requests: readonly SurfaceRequest[],
  options: { focusMode?: boolean } = {},
): SurfacePlan {
  const plan: SurfacePlan = { banner: null, toasts: [], queued: [], badges: [], suppressed: [] }
  const ordered = requests
    .map((request, index) => ({ request, index }))
    .sort((a, b) => (b.request.priority ?? 0) - (a.request.priority ?? 0) || a.index - b.index)
    .map((entry) => entry.request)

  for (const request of ordered) {
    if (options.focusMode) {
      plan.suppressed.push({ id: request.id, reason: 'focus-mode' })
      continue
    }
    if (request.kind === 'badge') {
      const count = request.count ?? 0
      if (!Number.isFinite(count) || count <= 0) {
        plan.suppressed.push({ id: request.id, reason: 'badge-without-count' })
        continue
      }
      plan.badges.push({ id: request.id, count: Math.floor(count) })
      continue
    }
    if (request.kind === 'banner') {
      if (plan.banner) plan.suppressed.push({ id: request.id, reason: 'banner-limit' })
      else plan.banner = request
      continue
    }
    if (plan.toasts.length < MAX_TOASTS_VISIBLE) plan.toasts.push(request)
    else if (plan.queued.length < MAX_TOASTS_QUEUED) plan.queued.push(request)
    else plan.suppressed.push({ id: request.id, reason: 'toast-queue-full' })
  }
  return plan
}

/** True when the plan leaves the screen clear enough to be a focus surface. */
export function isCalmScreen(plan: SurfacePlan): boolean {
  return plan.banner === null && plan.toasts.length === 0 && plan.badges.length === 0
}
