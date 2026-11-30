/**
 * Client helpers for session notes (spec 08 file 26), kept free of React
 * and the DOM so they unit-test without jsdom.
 *
 * `createAutosaver` implements "saved on typing pauses" (AMB-2600 rule 3):
 * each change restarts a short timer, and only when it fires (or on an
 * explicit flush, e.g. closing the panel) does the text go out. Two
 * identical texts in a row are sent once. The text goes only to the
 * save callback: nothing here counts, scores or logs it (AMB-2606).
 */

export interface AutosaverTimers {
  set(fn: () => void, ms: number): unknown
  clear(handle: unknown): void
}

export interface Autosaver {
  /** Text changed: restart the pause timer. */
  change(text: string): void
  /** Send now if there is unsent text (panel closing). Resolves when saved. */
  flush(): Promise<void>
  /** Drop pending text without saving (a dismissed reflection saves nothing). */
  cancel(): void
}

export const AUTOSAVE_PAUSE_MS = 800

export function createAutosaver(
  save: (text: string) => Promise<void>,
  timers: AutosaverTimers = {
    set: (fn, ms) => setTimeout(fn, ms),
    clear: (h) => clearTimeout(h as ReturnType<typeof setTimeout>),
  },
  pauseMs: number = AUTOSAVE_PAUSE_MS,
): Autosaver {
  let pending: string | null = null
  let lastSent: string | null = null
  let handle: unknown = null
  let inFlight: Promise<void> = Promise.resolve()

  const send = (): Promise<void> => {
    handle = null
    if (pending === null || pending === lastSent) return inFlight
    const text = pending
    lastSent = text
    // Chain so saves land in order and a flush waits for the one in flight.
    inFlight = inFlight
      .then(() => save(text))
      .catch(() => {
        // A failed save is retried by the next change or flush.
        if (lastSent === text) lastSent = null
      })
    return inFlight
  }

  return {
    change(text) {
      pending = text
      if (handle !== null) timers.clear(handle)
      handle = timers.set(() => void send(), pauseMs)
    },
    flush() {
      if (handle !== null) timers.clear(handle)
      return send()
    },
    cancel() {
      if (handle !== null) timers.clear(handle)
      handle = null
      pending = null
    },
  }
}

/** True when a keydown should open the note panel: bare "n", not while typing. */
export function isNoteShortcut(e: {
  key: string
  ctrlKey: boolean
  metaKey: boolean
  altKey: boolean
  targetTag?: string
  targetEditable?: boolean
}): boolean {
  if (e.key !== 'n' && e.key !== 'N') return false
  if (e.ctrlKey || e.metaKey || e.altKey) return false
  const tag = (e.targetTag ?? '').toLowerCase()
  if (tag === 'input' || tag === 'textarea' || tag === 'select') return false
  return !e.targetEditable
}

/** Seconds to a "m:ss" label for a note's offset from session start. */
export function offsetLabel(seconds: number): string {
  const s = Math.max(0, Math.round(seconds))
  return `${Math.floor(s / 60)}:${String(s % 60).padStart(2, '0')}`
}

/** How close a note is to its character limit: quiet, a gentle warning from 90%, or full. */
export function noteLimitState(length: number, max: number): 'ok' | 'near' | 'at' {
  if (length >= max) return 'at'
  return length >= Math.floor(max * 0.9) ? 'near' : 'ok'
}

/**
 * Catalog key for a failed note save. A 400 means the server refused the text (too long),
 * anything else is a connection or server problem where the text is kept and can be retried.
 */
export function noteSaveErrorKey(err: unknown): 'studios.notes.tooLong' | 'studios.notes.failed' {
  const status = (err as { status?: unknown } | null)?.status
  return status === 400 ? 'studios.notes.tooLong' : 'studios.notes.failed'
}
