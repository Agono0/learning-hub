/**
 * The device side of a study surface that lives on the server (Chunks, Resurface).
 *
 * The server holds the record. This device holds a cache of it so the screen opens at once, works
 * offline and keeps what the learner typed while a write is on its way. The cache is never the
 * record: every open asks the server, and the two are reconciled (see core `study-sync/reconcile`).
 *
 * Framework free on purpose. The screens read `getSnapshot()` and show `status` as it is; the
 * engine never reports a state it has not reached:
 *
 *   loading     nothing on this device, first read in flight (the screen has nothing to show yet)
 *   checking    showing this device's copy while the first read is in flight
 *   synced      this device and the server agree; `adopted` names what came from another device
 *               (kept until the learner's next edit, so a merge is told and not just done)
 *   pending     edits made, write not started (the short pause that batches typing)
 *   saving      a write is in flight
 *   offline     the server could not be reached; edits are kept here and retried
 *   signed-out  the server refused the session; edits are kept here and nothing is retried
 *   refused     the server refused the content (invalid, too large, or not allowed here)
 */
import { HubApiError, apiGet, apiSend } from '@/lib/transport'
import type { ReconcileResult } from '@learning-hub/core/study-sync/reconcile'
import { sameJson } from '@learning-hub/core/study-sync/reconcile'

export type SyncStatus =
  | { kind: 'loading' }
  | { kind: 'checking' }
  | { kind: 'synced'; adopted: string[] }
  | { kind: 'pending' }
  | { kind: 'saving' }
  | { kind: 'offline'; unsaved: boolean; neverRead: boolean }
  | { kind: 'signed-out'; unsaved: boolean }
  | { kind: 'refused'; reason: 'not-allowed' | 'invalid' | 'too-large' | 'conflict-loop' }

export interface SurfaceSnapshot<T> {
  state: T
  status: SyncStatus
  /** False until there is something truthful to draw: a cached copy, or the server's answer. */
  hydrated: boolean
}

interface ServerBody<T> {
  learnerId?: string
  state: T | null
  revision: number
  updatedAt: string | null
}

interface CacheEnvelope<T> {
  v: 1
  learnerId: string | null
  state: T
  base: T | null
  baseRevision: number
  dirty: boolean
}

export interface SurfaceSyncConfig<T extends object> {
  path: string
  cacheKey: string
  /** The pre-server localStorage key, read once and removed after the server has taken its content. */
  legacyKey?: string
  empty: T
  parse(raw: unknown): T | null
  reconcile(base: T | null, local: T, server: T): ReconcileResult<T>
  storage?: Pick<Storage, 'getItem' | 'setItem' | 'removeItem'> | null
  get?<R>(path: string): Promise<R>
  put?<R>(path: string, body: unknown): Promise<R>
  debounceMs?: number
  retryMs?: number
  maxConflictRounds?: number
}

/** `Storage` that never throws: a blocked store just means the cache does not persist. */
export function safeStorage(): SurfaceSyncConfig<object>['storage'] {
  try {
    return typeof window === 'undefined' ? null : window.localStorage
  } catch {
    return null
  }
}

export class SurfaceSync<T extends object> {
  private snap: SurfaceSnapshot<T>
  private listeners = new Set<() => void>()
  private base: T | null = null
  private baseRevision = 0
  private learnerId: string | null = null
  private dirty = false
  private busy: Promise<void> = Promise.resolve()
  private timer: ReturnType<typeof setTimeout> | null = null
  private retry: ReturnType<typeof setTimeout> | null = null
  private neverRead = true
  private stopped = false
  private hadLocalWork = false
  private adoptedNote: string[] = []
  private readonly cfg: Required<
    Pick<SurfaceSyncConfig<T>, 'debounceMs' | 'retryMs' | 'maxConflictRounds'>
  > &
    SurfaceSyncConfig<T>

  constructor(config: SurfaceSyncConfig<T>) {
    this.cfg = { debounceMs: 600, retryMs: 5000, maxConflictRounds: 5, ...config }
    this.snap = { state: config.empty, status: { kind: 'loading' }, hydrated: false }
  }

  // ─── Reading ───────────────────────────────────────────────────────────────

  getSnapshot = (): SurfaceSnapshot<T> => this.snap

  subscribe = (fn: () => void): (() => void) => {
    this.listeners.add(fn)
    return () => this.listeners.delete(fn)
  }

  private emit(next: Partial<SurfaceSnapshot<T>>): void {
    this.snap = { ...this.snap, ...next }
    for (const fn of this.listeners) fn()
  }

  private setStatus(status: SyncStatus): void {
    this.emit({ status })
  }

  // ─── Lifecycle ─────────────────────────────────────────────────────────────

  /** Read the cache, show it, then ask the server. Safe to call once per mount. */
  start(): Promise<void> {
    this.stopped = false
    const cached = this.readCache()
    if (cached) {
      this.base = cached.base
      this.baseRevision = cached.baseRevision
      this.learnerId = cached.learnerId
      this.dirty = cached.dirty
      this.hadLocalWork = cached.dirty
      this.emit({ state: cached.state, hydrated: true, status: { kind: 'checking' } })
    } else {
      const legacy = this.readLegacy()
      if (legacy) {
        this.base = null
        this.baseRevision = 0
        this.dirty = !sameJson(legacy, this.cfg.empty)
        this.hadLocalWork = this.dirty
        this.emit({ state: legacy, hydrated: true, status: { kind: 'checking' } })
      }
    }
    return this.refresh()
  }

  stop(): void {
    this.stopped = true
    if (this.timer) clearTimeout(this.timer)
    if (this.retry) clearTimeout(this.retry)
    this.timer = this.retry = null
  }

  /** Ask the server again (focus, back online, the learner pressing retry). */
  refresh(): Promise<void> {
    return this.enqueue(() => this.pull())
  }

  /** Edit the state. The change is cached at once and written after a short pause. */
  update(change: Partial<T> | ((prev: T) => T)): void {
    if (!this.snap.hydrated) return
    const next =
      typeof change === 'function' ? change(this.snap.state) : { ...this.snap.state, ...change }
    if (sameJson(next, this.snap.state)) return
    this.dirty = true
    this.hadLocalWork = true
    this.writeCache(next)
    this.adoptedNote = []
    const was = this.snap.status
    const status: SyncStatus =
      was.kind === 'offline' || was.kind === 'signed-out'
        ? { ...was, unsaved: true }
        : was.kind === 'saving'
          ? was
          : { kind: 'pending' }
    this.emit({ state: next, status })
    this.schedulePush()
  }

  /** Write now instead of after the pause (leaving the page, pressing retry). */
  flush(): Promise<void> {
    if (this.timer) clearTimeout(this.timer)
    this.timer = null
    // A leaving screen still owes the server its last edits, so a flush runs after stop().
    return this.enqueue(() => this.push(), true)
  }

  // ─── Internals ─────────────────────────────────────────────────────────────

  private enqueue(job: () => Promise<void>, evenIfStopped = false): Promise<void> {
    const run = this.busy.then(() => (this.stopped && !evenIfStopped ? undefined : job()))
    this.busy = run.catch(() => undefined)
    return run
  }

  private schedulePush(): void {
    if (this.timer) clearTimeout(this.timer)
    this.timer = setTimeout(() => {
      this.timer = null
      void this.enqueue(() => this.push())
    }, this.cfg.debounceMs)
  }

  private scheduleRetry(): void {
    if (this.retry || this.stopped) return
    this.retry = setTimeout(() => {
      this.retry = null
      void this.enqueue(() => (this.dirty ? this.push() : this.pull()))
    }, this.cfg.retryMs)
  }

  private get<R>(path: string): Promise<R> {
    return this.cfg.get ? this.cfg.get<R>(path) : apiGet<R>(path)
  }

  private put<R>(path: string, body: unknown): Promise<R> {
    return this.cfg.put ? this.cfg.put<R>(path, body) : apiSend<R>(path, 'PUT', body)
  }

  private readCache(): CacheEnvelope<T> | null {
    const store = this.cfg.storage
    if (!store) return null
    try {
      const raw = store.getItem(this.cfg.cacheKey)
      if (!raw) return null
      const env = JSON.parse(raw) as Partial<CacheEnvelope<unknown>>
      if (env.v !== 1) return null
      const state = this.cfg.parse(env.state)
      if (!state) return null
      const base = env.base ? this.cfg.parse(env.base) : null
      return {
        v: 1,
        learnerId: typeof env.learnerId === 'string' ? env.learnerId : null,
        state,
        base,
        baseRevision: Number.isInteger(env.baseRevision) ? (env.baseRevision as number) : 0,
        dirty: env.dirty === true,
      }
    } catch {
      return null
    }
  }

  private readLegacy(): T | null {
    const store = this.cfg.storage
    if (!store || !this.cfg.legacyKey) return null
    try {
      const raw = store.getItem(this.cfg.legacyKey)
      return raw ? this.cfg.parse(JSON.parse(raw)) : null
    } catch {
      return null
    }
  }

  private writeCache(state: T): void {
    const store = this.cfg.storage
    if (!store) return
    const env: CacheEnvelope<T> = {
      v: 1,
      learnerId: this.learnerId,
      state,
      base: this.base,
      baseRevision: this.baseRevision,
      dirty: this.dirty,
    }
    try {
      store.setItem(this.cfg.cacheKey, JSON.stringify(env))
    } catch {
      // A full or blocked store only costs the offline copy; the server write still goes ahead.
    }
  }

  private dropLegacy(): void {
    if (!this.cfg.legacyKey || !this.cfg.storage) return
    try {
      this.cfg.storage.removeItem(this.cfg.legacyKey)
    } catch {
      // Nothing to do: the key is read only when the v2 cache is absent.
    }
  }

  /** Classify a failed request into the status the learner should see. */
  private failed(err: unknown): void {
    const status = err instanceof HubApiError ? err.status : 0
    if (status === 401) this.setStatus({ kind: 'signed-out', unsaved: this.dirty })
    else if (status === 403) this.setStatus({ kind: 'refused', reason: 'not-allowed' })
    else if (status === 413) this.setStatus({ kind: 'refused', reason: 'too-large' })
    else if (status === 400) this.setStatus({ kind: 'refused', reason: 'invalid' })
    else {
      // No answer, a timeout or a 5xx: the server may be fine, and the edits are safe here.
      this.setStatus({ kind: 'offline', unsaved: this.dirty, neverRead: this.neverRead })
      this.scheduleRetry()
    }
  }

  /** Take a server record into this device. Returns true when a write is still owed. */
  private take(server: ServerBody<T>): boolean {
    const serverState = server.state ? this.cfg.parse(server.state) : null
    this.neverRead = false
    if (server.learnerId && this.learnerId && server.learnerId !== this.learnerId) {
      // The cache belongs to someone else who used this browser: it is not this learner's work.
      this.base = null
      this.baseRevision = 0
      this.dirty = false
      this.hadLocalWork = false
      this.emit({ state: this.cfg.empty })
    }
    if (server.learnerId) this.learnerId = server.learnerId
    const local = this.snap.state
    if (!serverState) {
      // The server holds nothing for this learner (or nothing readable): this device's copy is the
      // first save. An untouched empty state is not worth a write.
      this.baseRevision = server.revision
      this.base = null
      this.dirty = this.dirty || (!sameJson(local, this.cfg.empty) && this.hadLocalWork)
      this.writeCache(local)
      this.emit({
        hydrated: true,
        status: this.dirty ? this.snap.status : { kind: 'synced', adopted: [] },
      })
      return this.dirty
    }
    const result = this.cfg.reconcile(this.base, local, serverState)
    this.base = serverState
    this.baseRevision = server.revision
    this.dirty = result.needsWrite
    this.writeCache(result.merged)
    if (result.changedLocal && result.report.adopted.length) {
      this.adoptedNote = [...new Set([...this.adoptedNote, ...result.report.adopted])]
    }
    this.emit({
      state: result.merged,
      hydrated: true,
      status: this.dirty ? this.snap.status : { kind: 'synced', adopted: this.adoptedNote },
    })
    this.hadLocalWork = this.dirty
    if (!this.dirty) this.dropLegacy()
    return this.dirty
  }

  private async pull(): Promise<void> {
    if (this.dirty && this.timer) return // a write is about to carry the edits and reconcile itself
    try {
      const server = await this.get<ServerBody<T>>(this.cfg.path)
      const owed = this.take(server)
      if (owed) await this.push()
    } catch (err) {
      if (!this.snap.hydrated) this.emit({ hydrated: true, status: { kind: 'loading' } })
      this.failed(err)
    }
  }

  private async push(): Promise<void> {
    if (!this.dirty) return
    for (let round = 0; round < this.cfg.maxConflictRounds; round += 1) {
      const sent = this.snap.state
      this.setStatus({ kind: 'saving' })
      try {
        const saved = await this.put<ServerBody<T>>(this.cfg.path, {
          baseRevision: this.baseRevision,
          state: sent,
        })
        if (saved.learnerId) this.learnerId = saved.learnerId
        this.neverRead = false
        this.base = sent
        this.baseRevision = saved.revision
        // Edits made while the write was in flight are not in `sent`: they stay owed.
        this.dirty = !sameJson(this.snap.state, sent)
        this.writeCache(this.snap.state)
        if (this.dirty) {
          this.schedulePush()
          this.setStatus({ kind: 'pending' })
        } else {
          this.dropLegacy()
          this.setStatus({ kind: 'synced', adopted: this.adoptedNote })
        }
        return
      } catch (err) {
        if (err instanceof HubApiError && err.status === 409 && err.code === 'revision_conflict') {
          const current = err.detail as ServerBody<T> | undefined
          if (!current) {
            this.failed(err)
            return
          }
          const owed = this.take({ ...current, learnerId: current.learnerId })
          if (!owed) return
          continue
        }
        this.failed(err)
        return
      }
    }
    this.setStatus({ kind: 'refused', reason: 'conflict-loop' })
  }
}
