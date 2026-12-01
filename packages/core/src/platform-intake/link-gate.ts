/**
 * @file link-gate.ts
 * @description Rate limit and holding queue for incoming links and shares (spec 25, PLAT-540, PLAT-541,
 * PLAT-545, PLAT-551, PLAT-203 rule 4).
 *
 * Pure and clock-injected. A link that arrives while the app cannot act on it (locked, in first-run setup,
 * signed out, or mid-update) waits in a one-slot queue: only the most recent one is kept, it expires after
 * five minutes (proposal), and an abandoned setup drops it without a word.
 */

/** Links per second the handler accepts before it drops the rest (PLAT-545 rule 1, proposal). */
export const LINK_RATE_PER_SECOND = 10
/** How long a held link lives (PLAT-540 rule 3, proposal). */
export const HELD_LINK_TTL_MS = 5 * 60 * 1000

export interface RateLimiter {
  /** True when the item may proceed; false when it is dropped. Dropped items are counted, never logged. */
  allow(nowMs: number, source?: string): boolean
  dropped(): number
}

/** Sliding one-second window, per source when the OS reports one, shared otherwise. */
export function createRateLimiter(limit: number = LINK_RATE_PER_SECOND): RateLimiter {
  const windows = new Map<string, number[]>()
  let drops = 0
  return {
    allow(nowMs, source = '*') {
      const recent = (windows.get(source) ?? []).filter((t) => nowMs - t < 1000)
      if (recent.length >= limit) {
        windows.set(source, recent)
        drops += 1
        return false
      }
      recent.push(nowMs)
      windows.set(source, recent)
      // Keep the map from growing without bound when many sources appear.
      if (windows.size > 64) {
        for (const [key, stamps] of windows) {
          if (stamps.every((t) => nowMs - t >= 1000)) windows.delete(key)
        }
      }
      return true
    },
    dropped: () => drops,
  }
}

/** Why the app cannot act on a link right now. */
export interface AppGateState {
  locked: boolean
  onboarding: boolean
  signedIn: boolean
  updating: boolean
}

export type GateBlock = 'locked' | 'onboarding' | 'signed_out' | 'updating'

/** The first reason the app cannot act yet, in the order the user would clear them, or null when it can. */
export function blockingReason(state: AppGateState, needsAccount: boolean): GateBlock | null {
  if (state.updating) return 'updating'
  if (state.onboarding) return 'onboarding'
  if (state.locked) return 'locked'
  if (needsAccount && !state.signedIn) return 'signed_out'
  return null
}

export interface HeldItem<T> {
  item: T
  needsAccount: boolean
  heldAtMs: number
}

export interface HoldingQueue<T> {
  /** Hold an item. A newer one replaces an older one (PLAT-540 rule 4). */
  hold(item: T, needsAccount: boolean, nowMs: number): void
  /**
   * Take the held item when the app can act on it now. Returns null when nothing is held, it expired, or the
   * app is still blocked. An expired item is dropped.
   */
  release(state: AppGateState, nowMs: number): T | null
  /** Drop what is held without acting (abandoned onboarding, PLAT-541 rule 3). */
  clear(): void
  /** Whether something is waiting. Reveals nothing about what (PLAT-540 rule 2). */
  isHolding(nowMs: number): boolean
}

export function createHoldingQueue<T>(ttlMs: number = HELD_LINK_TTL_MS): HoldingQueue<T> {
  let held: HeldItem<T> | null = null
  const live = (nowMs: number) => held !== null && nowMs - held.heldAtMs < ttlMs
  return {
    hold(item, needsAccount, nowMs) {
      held = { item, needsAccount, heldAtMs: nowMs }
    },
    release(state, nowMs) {
      if (held === null) return null
      if (!live(nowMs)) {
        held = null
        return null
      }
      if (blockingReason(state, held.needsAccount) !== null) return null
      const { item } = held
      held = null
      return item
    },
    clear() {
      held = null
    },
    isHolding(nowMs) {
      if (held !== null && !live(nowMs)) held = null
      return held !== null
    },
  }
}
