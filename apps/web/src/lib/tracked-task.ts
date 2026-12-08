'use client'

/**
 * Tracked-task state (#7698) — the one piece of client state the task family was missing.
 *
 * Three surfaces were written and unreachable because nothing on the web knew which task was being
 * tracked: the tab title (`useTrackedTitle`), the row chip (`TrackedTaskIndicator`), and the
 * `POST /api/tasks-time/*` routes, which no client called. They all read this.
 *
 * What it carries is exactly what those surfaces need: the tracked task's id (or none), the instant
 * the session began, the title the chrome shows, and the task's server-derived per-day map (the map
 * is never computed here — `POST /api/tasks-time/stop` answers with the authoritative one and this
 * adopts it).
 *
 * It lives in `localStorage` rather than in a React context because the title is written from the
 * app shell while the row lives inside the tasks route: a provider would have to wrap both, and a
 * reload mid-session is exactly when a tracker is most likely to be interrupted. A stored session
 * keeps its start instant, so the time it logs after a reload is the time that actually passed.
 *
 * Failure rule: if the stop request fails, the state is kept, not cleared. Losing the session would
 * lose the reader's time; keeping it means the next stop flushes it.
 */
import { useSyncExternalStore } from 'react'
import { apiSend } from '@/lib/transport'

/** The fields every writer of this state supplies. */
export interface TrackedTaskPayload {
  id: number
  title: string
  timeSpentOnDay?: Record<string, number>
}

export interface TrackedTaskState {
  /** The task being tracked, or null when nothing is. */
  taskId: number | null
  /** The tracked task's title, for the tab title. */
  title: string | null
  /** ISO instant the current session began; null when nothing is tracked. */
  startedAt: string | null
  /** The task's server-derived per-day map, as last seen. */
  timeSpentOnDay: Record<string, number>
}

/** Nothing tracked. A module constant so the server snapshot and an idle client agree by identity. */
export const NO_TRACKED_TASK: TrackedTaskState = {
  taskId: null,
  title: null,
  startedAt: null,
  timeSpentOnDay: {},
}

const STORAGE_KEY = 'lh-tracked-task'

let state: TrackedTaskState = NO_TRACKED_TASK
let hydrated = false
const listeners = new Set<() => void>()

function emit(): void {
  for (const listener of [...listeners]) listener()
}

function isTrackedState(value: unknown): value is TrackedTaskState {
  if (typeof value !== 'object' || value === null) return false
  const v = value as Partial<TrackedTaskState>
  const map = v.timeSpentOnDay
  return (
    (v.taskId === null || typeof v.taskId === 'number') &&
    (v.title === null || typeof v.title === 'string') &&
    (v.startedAt === null || typeof v.startedAt === 'string') &&
    typeof map === 'object' &&
    map !== null &&
    Object.values(map).every((ms) => typeof ms === 'number')
  )
}

function read(): TrackedTaskState {
  if (typeof window === 'undefined') return NO_TRACKED_TASK
  try {
    const raw = window.localStorage.getItem(STORAGE_KEY)
    if (raw === null) return NO_TRACKED_TASK
    const parsed: unknown = JSON.parse(raw)
    // A half-written or older-shaped record is dropped rather than trusted: a bogus startedAt
    // would log minutes nobody spent.
    return isTrackedState(parsed) ? parsed : NO_TRACKED_TASK
  } catch {
    return NO_TRACKED_TASK
  }
}

function persist(): void {
  if (typeof window === 'undefined') return
  try {
    window.localStorage.setItem(STORAGE_KEY, JSON.stringify(state))
  } catch {
    // Private mode or a full quota: the session still works in memory for this page's lifetime.
  }
}

function set(next: TrackedTaskState): void {
  state = next
  persist()
  emit()
}

/** The current snapshot, read from storage once on first use. */
export function trackedTaskSnapshot(): TrackedTaskState {
  if (!hydrated) {
    state = read()
    hydrated = true
  }
  return state
}

export function subscribeTrackedTask(listener: () => void): () => void {
  listeners.add(listener)
  return () => {
    listeners.delete(listener)
  }
}

/** The tracked task, re-rendering on every start, stop and sync. */
export function useTrackedTask(): TrackedTaskState {
  return useSyncExternalStore(subscribeTrackedTask, trackedTaskSnapshot, () => NO_TRACKED_TASK)
}

/** Milliseconds the current session has run, or 0 when nothing is tracked. */
export function trackedElapsedMs(snapshot: TrackedTaskState, now = Date.now()): number {
  if (snapshot.startedAt === null) return 0
  const started = Date.parse(snapshot.startedAt)
  if (!Number.isFinite(started)) return 0
  return Math.max(0, now - started)
}

/**
 * Begin tracking a task. Starting a second task replaces the first: the row that starts it stops
 * the previous target through {@link stopTrackedTask} first, so no session is silently abandoned.
 */
export function startTrackedTask(task: TrackedTaskPayload, now = new Date()): void {
  set({
    taskId: task.id,
    title: task.title,
    startedAt: now.toISOString(),
    timeSpentOnDay: task.timeSpentOnDay ?? {},
  })
}

/** Adopt fresher fields for the task already being tracked (a refetch, a rename). */
export function syncTrackedTask(task: TrackedTaskPayload): void {
  if (state.taskId !== task.id) return
  set({ ...state, title: task.title, timeSpentOnDay: task.timeSpentOnDay ?? state.timeSpentOnDay })
}

/**
 * Stop tracking and flush the session. The server answers with the task's authoritative per-day
 * map, which the caller uses to refresh the row.
 *
 * `ok: false` means the flush did not land; the state is kept so a retry still has the time.
 */
export async function stopTrackedTask(
  now = Date.now(),
): Promise<{ ok: boolean; task: TrackedTaskPayload | null }> {
  const snapshot = trackedTaskSnapshot()
  if (snapshot.taskId === null) return { ok: true, task: null }
  const sessionMs = trackedElapsedMs(snapshot, now)
  try {
    let task: TrackedTaskPayload | null = null
    // Under a second there is nothing to log: the route refuses a sub-second session anyway, so a
    // start-then-stop leaves no row behind.
    if (sessionMs >= 1_000) {
      const res = await apiSend<{ task?: TrackedTaskPayload }>('/api/tasks-time/stop', 'POST', {
        taskId: snapshot.taskId,
        sessionMs,
        startedAt: snapshot.startedAt ?? undefined,
        source: 'manual',
      })
      task = res?.task ?? null
    }
    set(NO_TRACKED_TASK)
    return { ok: true, task }
  } catch {
    return { ok: false, task: null }
  }
}

/** Forget the tracked task without logging it (sign-out, a deleted task). */
export function clearTrackedTask(): void {
  set(NO_TRACKED_TASK)
}
