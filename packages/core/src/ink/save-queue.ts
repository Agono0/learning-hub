/**
 * Deferred ink saves (spec 18/20 IRQ-001 rule 4: "the render path never waits on storage or network
 * while drawing").
 *
 * The reader used to send one request per committed edit, so a quick run of strokes queued a request
 * each and a later one could land before an earlier one. This queue keeps the newest payload, sends at
 * most one request at a time, and only once the page has been still for a beat, so the pen loop never
 * awaits a write and a page that changed five times sends once.
 *
 * It is not a retry loop: a failed send leaves the newest payload pending and counts the failure, and
 * the next edit tries again. A page the reader left with a failed save is stated to them by the caller,
 * not swallowed here.
 */

/** How long the page stays still before its ink is written. */
export const SAVE_SETTLE_MS = 400

export interface InkSaveCounters {
  /** Requests that reached the server. */
  sent: number
  /** Pushes that replaced a payload that had not been sent yet. */
  coalesced: number
  /** Requests that failed. */
  failed: number
}

export interface InkSaveQueueOptions<T> {
  /** The write itself. Called at most once at a time. */
  send: (payload: T) => Promise<unknown>
  settleMs?: number
  /** Called once per failed write, so the page can say the work is not saved. */
  onError?: (error: unknown) => void
  /** Injected timer, so a test needs no fake clock. Defaults to setTimeout/clearTimeout. */
  schedule?: (run: () => void, ms: number) => unknown
  cancel?: (handle: unknown) => void
}

const defaultSchedule = (run: () => void, ms: number) => setTimeout(run, ms)
const defaultCancel = (handle: unknown) => clearTimeout(handle as ReturnType<typeof setTimeout>)

export class InkSaveQueue<T> {
  private readonly send: (payload: T) => Promise<unknown>
  private readonly settleMs: number
  private readonly onError: ((error: unknown) => void) | undefined
  private readonly schedule: (run: () => void, ms: number) => unknown
  private readonly cancel: (handle: unknown) => void
  private pending: T | null = null
  private timer: unknown = null
  private sending = false
  private closed = false
  private readonly counters: InkSaveCounters = { sent: 0, coalesced: 0, failed: 0 }

  constructor(options: InkSaveQueueOptions<T>) {
    this.send = options.send
    this.settleMs = options.settleMs ?? SAVE_SETTLE_MS
    this.onError = options.onError
    this.schedule = options.schedule ?? defaultSchedule
    this.cancel = options.cancel ?? defaultCancel
  }

  /**
   * Take a new payload. Nothing is sent from here: the write happens after the page is still, so a
   * caller inside a pointer handler never waits on the network.
   */
  push(payload: T): void {
    if (this.closed) return
    if (this.pending !== null) this.counters.coalesced += 1
    this.pending = payload
    this.arm()
  }

  /** Send the newest payload now. A second call while a write is in flight is a no-op. */
  async flush(): Promise<void> {
    if (this.sending) return
    const payload = this.pending
    if (payload === null) return
    this.pending = null
    this.sending = true
    try {
      await this.send(payload)
      this.counters.sent += 1
    } catch (error) {
      this.counters.failed += 1
      // Keep the newest payload: a later edit replaces it, and the next push tries again.
      if (this.pending === null) this.pending = payload
      this.onError?.(error)
    } finally {
      this.sending = false
    }
    // An edit that arrived while the write was in flight is sent after it, not before it.
    if (this.pending !== null && !this.closed) this.arm()
  }

  /** The payload waiting to be written, or null when everything is written. */
  pendingPayload(): T | null {
    return this.pending
  }

  isSending(): boolean {
    return this.sending
  }

  stats(): InkSaveCounters {
    return { ...this.counters }
  }

  /** Stop scheduling writes. Anything pending stays pending and is never sent by this queue. */
  close(): void {
    this.closed = true
    if (this.timer !== null) {
      this.cancel(this.timer)
      this.timer = null
    }
  }

  private arm(): void {
    if (this.closed) return
    if (this.timer !== null) this.cancel(this.timer)
    this.timer = this.schedule(() => {
      this.timer = null
      void this.flush()
    }, this.settleMs)
  }
}
