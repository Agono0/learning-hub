/**
 * The share retry scheduler (CAP-12, SHR-010).
 *
 * The rules live in `@learning-hub/core/capture/share-retry`: three automatic attempts at 2, 8 and 30
 * seconds after each failure, and a seven day payload keep. This module is what runs them. While the
 * page is open a single timer fires the next due attempt through the existing drain, and stops on
 * success or when the budget is spent. The schedule is kept under its own storage key, not on the
 * outbox row, so a closed tab continues the same budget on the next open instead of restarting it.
 * There is no background alarm: nothing runs while the page is closed.
 *
 * Time, storage, timers and the outbox are injected so the schedule is testable with a fake clock.
 */
import { keepPayload, nextRetry } from '@learning-hub/core/capture/share-retry'

export const SHARE_RETRY_KEY = 'lh.share.retry.v1'

/** What the scheduler needs to know about one outbox row. */
export interface ShareRetryRow {
  clientId: string
  state: 'waiting' | 'sending' | 'failed'
  tries: number
}

export interface ShareRetryEntry {
  /** Automatic retries already sent for this row. */
  retries: number
  /** When the next automatic attempt is due, or null once the budget is spent. */
  nextAttemptAt: number | null
  /** The last time this row was attempted; the seven day keep counts from here. */
  lastAttemptAt: number
}

interface Persisted {
  entries: Record<string, ShareRetryEntry>
  /** Payloads dropped after the keep window whose single notice has not been shown yet. */
  droppedNotice: number
}

export interface ShareRetryDeps {
  now: () => number
  storage: { getItem(key: string): string | null; setItem(key: string, value: string): void }
  setTimer: (fn: () => void, ms: number) => unknown
  clearTimer: (handle: unknown) => void
  list: () => Promise<ShareRetryRow[]>
  remove: (clientId: string) => Promise<void>
  /** One send through the existing drain path. */
  drain: () => Promise<unknown>
  /** Called after any change a view should re-read. */
  onChange?: () => void
}

/**
 * When a row's next automatic attempt is due, read from the stored schedule: a time in ms, or null when
 * the row has no waiting retry (not tracked, or its budget is spent). The drain calls this to skip a row
 * that is not due yet, so a failed share never goes out faster than the 2, 8 and 30 second budget. The
 * arithmetic stays in the scheduler; this only reads what it wrote.
 */
export function shareRetryDueAt(
  clientId: string,
  storage: Pick<Storage, 'getItem'> | null = typeof window === 'undefined'
    ? null
    : (() => {
        try {
          return window.localStorage
        } catch {
          return null
        }
      })(),
): number | null {
  if (storage === null) return null
  try {
    const raw = storage.getItem(SHARE_RETRY_KEY)
    if (raw === null) return null
    const parsed = JSON.parse(raw) as Partial<Persisted>
    const at = parsed.entries?.[clientId]?.nextAttemptAt
    return typeof at === 'number' ? at : null
  } catch {
    return null
  }
}

export interface ShareRetryScheduler {
  /** Read the outbox, start tracking new failures, drop expired payloads, arm the timer. */
  sync(): Promise<void>
  /** The entry for a row, or null when it is not tracked. */
  entry(clientId: string): ShareRetryEntry | null
  /** A manual retry gives the row a fresh budget. */
  reset(clientId: string): void
  /** The count of expired payloads to announce once; reading it clears it. */
  takeDroppedNotice(): number
  stop(): void
}

export function createShareRetryScheduler(deps: ShareRetryDeps): ShareRetryScheduler {
  let handle: unknown = null
  let running = false
  const state: Persisted = load()

  function load(): Persisted {
    try {
      const raw = deps.storage.getItem(SHARE_RETRY_KEY)
      if (raw === null) return { entries: {}, droppedNotice: 0 }
      const parsed = JSON.parse(raw) as Partial<Persisted>
      return {
        entries:
          parsed.entries !== undefined && typeof parsed.entries === 'object' ? parsed.entries : {},
        droppedNotice: typeof parsed.droppedNotice === 'number' ? parsed.droppedNotice : 0,
      }
    } catch {
      return { entries: {}, droppedNotice: 0 }
    }
  }

  function save(): void {
    try {
      deps.storage.setItem(SHARE_RETRY_KEY, JSON.stringify(state))
    } catch {
      // Storage full or blocked: the schedule then lives in memory for this page only.
    }
  }

  function arm(): void {
    if (handle !== null) deps.clearTimer(handle)
    handle = null
    const due = Object.values(state.entries)
      .map((e) => e.nextAttemptAt)
      .filter((t): t is number => t !== null)
    if (due.length === 0) return
    const wait = Math.max(0, Math.min(...due) - deps.now())
    handle = deps.setTimer(() => {
      handle = null
      void fire()
    }, wait)
  }

  async function fire(): Promise<void> {
    if (running) return
    running = true
    try {
      const now = deps.now()
      const dueIds = Object.entries(state.entries)
        .filter(([, e]) => e.nextAttemptAt !== null && e.nextAttemptAt <= now)
        .map(([id]) => id)
      if (dueIds.length > 0) {
        await deps.drain()
        const after = await deps.list()
        const stamp = deps.now()
        for (const id of dueIds) {
          const entry = state.entries[id]
          const row = after.find((r) => r.clientId === id)
          if (entry === undefined) continue
          if (row === undefined) {
            delete state.entries[id] // sent: the budget ends with the success
            continue
          }
          const retries = entry.retries + 1
          const next = nextRetry(retries)
          state.entries[id] = {
            retries,
            lastAttemptAt: stamp,
            nextAttemptAt:
              next.kind === 'retry' && row.state !== 'failed' ? stamp + next.delayMs : null,
          }
        }
        save()
        deps.onChange?.()
      }
    } finally {
      running = false
      arm()
    }
  }

  async function sync(): Promise<void> {
    const rows = await deps.list()
    const now = deps.now()
    const live = new Set(rows.map((r) => r.clientId))
    let changed = false
    for (const id of Object.keys(state.entries)) {
      if (!live.has(id)) {
        delete state.entries[id]
        changed = true
      }
    }
    for (const row of rows) {
      let entry = state.entries[row.clientId]
      if (entry === undefined) {
        // Only a row that has failed at least once is scheduled; a fresh one goes out on its own.
        if (row.tries < 1) continue
        const next = row.state === 'failed' ? { kind: 'stop' as const } : nextRetry(0)
        entry = {
          retries: 0,
          lastAttemptAt: now,
          nextAttemptAt: next.kind === 'retry' ? now + next.delayMs : null,
        }
        state.entries[row.clientId] = entry
        changed = true
      }
      if (!keepPayload(entry.lastAttemptAt, now).keep) {
        await deps.remove(row.clientId)
        delete state.entries[row.clientId]
        state.droppedNotice += 1
        changed = true
      }
    }
    if (changed) {
      save()
      deps.onChange?.()
    }
    arm()
  }

  return {
    sync,
    entry: (clientId) => state.entries[clientId] ?? null,
    reset(clientId) {
      delete state.entries[clientId]
      save()
      arm()
    },
    takeDroppedNotice() {
      const n = state.droppedNotice
      if (n > 0) {
        state.droppedNotice = 0
        save()
      }
      return n
    },
    stop() {
      if (handle !== null) deps.clearTimer(handle)
      handle = null
    },
  }
}
