/**
 * Preview cache and fetch queue (spec 05 KNW-574). A closed card cancels its fetch, the cache keeps
 * the last 200 previews for 5 minutes, an edited page drops its entry, at most two fetches run at
 * once and a slow fetch shows a skeleton instead of nothing.
 *
 * The clock, the loader and the abort signals are injected, so the rules are unit-testable and the
 * card and any other surface share one implementation.
 */
export const PREVIEW_CACHE_MAX = 200
export const PREVIEW_CACHE_TTL_MS = 5 * 60 * 1000
export const PREVIEW_MAX_PARALLEL = 2
/** How long a fetch may take before the card shows its skeleton (KNW-574 rule 6). */
export const PREVIEW_SKELETON_MS = 1000

export interface PreviewCacheOptions<T> {
  /** Loads one preview. `signal` aborts when the caller goes away. */
  load: (id: string, signal: AbortSignal) => Promise<T>
  now?: () => number
  max?: number
  ttlMs?: number
  parallel?: number
}

interface Entry<T> {
  value: T
  at: number
}

interface Pending<T> {
  promise: Promise<T>
  controller: AbortController
}

export class PreviewCache<T> {
  private readonly entries = new Map<string, Entry<T>>()
  private readonly inflight = new Map<string, Pending<T>>()
  private readonly queue: Array<{ controller: AbortController; run: () => void }> = []
  private running = 0
  private readonly load: (id: string, signal: AbortSignal) => Promise<T>
  private readonly now: () => number
  private readonly max: number
  private readonly ttlMs: number
  private readonly parallel: number

  constructor(options: PreviewCacheOptions<T>) {
    this.load = options.load
    this.now = options.now ?? (() => Date.now())
    this.max = options.max ?? PREVIEW_CACHE_MAX
    this.ttlMs = options.ttlMs ?? PREVIEW_CACHE_TTL_MS
    this.parallel = options.parallel ?? PREVIEW_MAX_PARALLEL
  }

  /** Entries still inside their 5 minutes. */
  get size(): number {
    this.sweep()
    return this.entries.size
  }

  /** How many fetches are running right now. */
  get active(): number {
    return this.running
  }

  /** A cached preview, or undefined when absent or expired (KNW-574 rule 3). */
  get(id: string): T | undefined {
    const entry = this.entries.get(id)
    if (!entry) return undefined
    if (this.now() - entry.at >= this.ttlMs) {
      this.entries.delete(id)
      return undefined
    }
    // Re-insert so the least recently used entry is the first to go.
    this.entries.delete(id)
    this.entries.set(id, entry)
    return entry.value
  }

  /** Store a preview, dropping the oldest entry once the cache is full (rule 2). */
  set(id: string, value: T): void {
    this.entries.delete(id)
    this.entries.set(id, { value, at: this.now() })
    while (this.entries.size > this.max) {
      const oldest = this.entries.keys().next().value
      if (oldest === undefined) break
      this.entries.delete(oldest)
    }
  }

  /** An edited page drops its entry so the next hover reads the new text (rule 4). */
  invalidate(id: string): void {
    this.entries.delete(id)
  }

  clear(): void {
    this.entries.clear()
  }

  /**
   * The preview for a page: from the cache when it is there, otherwise a fetch that waits its turn
   * behind the running ones. Aborting the signal cancels the fetch (rule 1), and the result is not
   * stored when the caller is gone.
   */
  async preview(id: string, signal?: AbortSignal): Promise<T> {
    const cached = this.get(id)
    if (cached !== undefined) return cached
    const pending = this.inflight.get(id)
    if (pending) return this.attach(pending, signal)
    const controller = new AbortController()
    const promise = new Promise<T>((resolve, reject) => {
      this.queue.push({
        controller,
        run: () => {
          this.load(id, controller.signal)
            .then((value) => {
              if (!controller.signal.aborted) this.set(id, value)
              resolve(value)
            })
            .catch(reject)
            .finally(() => {
              this.inflight.delete(id)
              this.running -= 1
              this.next()
            })
        },
      })
      this.next()
    })
    this.inflight.set(id, { promise, controller })
    return this.attach({ promise, controller }, signal)
  }

  /** Stop a fetch that is queued or running because the card closed (rule 1). */
  cancel(id: string): void {
    const pending = this.inflight.get(id)
    if (!pending) return
    this.inflight.delete(id)
    const index = this.queue.findIndex((job) => job.controller === pending.controller)
    if (index >= 0) this.queue.splice(index, 1)
    pending.controller.abort()
  }

  /** A second caller shares the running fetch and can walk away without stopping it. */
  private attach(pending: Pending<T>, signal?: AbortSignal): Promise<T> {
    if (!signal) return pending.promise
    if (signal.aborted) {
      pending.controller.abort()
      return Promise.reject(new DOMException('aborted', 'AbortError'))
    }
    return new Promise<T>((resolve, reject) => {
      const onAbort = () => {
        pending.controller.abort()
        reject(new DOMException('aborted', 'AbortError'))
      }
      signal.addEventListener('abort', onAbort, { once: true })
      pending.promise.then(
        (value) => {
          signal.removeEventListener('abort', onAbort)
          resolve(value)
        },
        (err) => {
          signal.removeEventListener('abort', onAbort)
          reject(err)
        },
      )
    })
  }

  private next(): void {
    while (this.running < this.parallel && this.queue.length > 0) {
      const job = this.queue.shift()!
      this.running += 1
      job.run()
    }
  }

  private sweep(): void {
    const now = this.now()
    for (const [id, entry] of this.entries)
      if (now - entry.at >= this.ttlMs) this.entries.delete(id)
  }
}
