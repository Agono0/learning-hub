'use client'

/**
 * Speech ducking bus (AMB-106).
 *
 * When the app speaks (tutor voice, timer announcements, read-aloud), the
 * ambient mixer bus ducks by a fixed 12 dB over 300 ms and restores over
 * 400 ms after speech ends. Ducking is a temporary bus gain: it never
 * touches stored channel or master volumes (rule 2). Overlapping speech
 * sources keep the bus ducked until the last one ends (rule 3) via a
 * reference count. The user can disable ducking in sound settings (rule 4).
 *
 * The controller is platform-neutral: it drives a small `DuckGainAdapter`
 * so the gain math and refcount are unit-testable in Node, while the
 * browser adapter below maps 12 dB onto the engine's duck GainNode.
 */

/** dB to linear amplitude. -12 dB ~= 0.251. */
export function dbToGain(db: number): number {
  return Math.pow(10, db / 20)
}

export const DUCK_SPEC = {
  /** Duck depth (AMB-106 rule 1). */
  depthDb: -12,
  /** Ramp down when speech starts, ms (rule 1). */
  attackMs: 300,
  /** Ramp back up after the last speech source ends, ms (rule 1). */
  releaseMs: 400,
  /**
   * If speech fails to start, the caller releases the hold right away (the
   * release is idempotent), so the bus restores well inside the 1-second
   * window (rule 6).
   */
  failRestoreMs: 1000,
} as const

/** Minimal gain surface the controller needs. */
export interface DuckGainAdapter {
  /** Ramp the bus gain multiplier to `target` over `rampMs`. */
  rampTo(target: number, rampMs: number): void
}

export type DuckEvent = 'audio.duck.start' | 'audio.duck.end'

export class DuckController {
  private refs = 0
  private enabled: boolean
  private readonly adapter: DuckGainAdapter
  private readonly onEvent?: (event: DuckEvent) => void

  constructor(
    adapter: DuckGainAdapter,
    options: { enabled?: boolean; onEvent?: (e: DuckEvent) => void } = {},
  ) {
    this.adapter = adapter
    this.enabled = options.enabled ?? true
    this.onEvent = options.onEvent
  }

  /** Live toggle from the sound-settings screen (rule 4). */
  setEnabled(enabled: boolean): void {
    this.enabled = enabled
    if (!enabled && this.refs > 0) {
      // Turning ducking off mid-speech restores immediately, still ramped.
      this.adapter.rampTo(1, DUCK_SPEC.releaseMs)
    } else if (enabled && this.refs > 0) {
      this.adapter.rampTo(dbToGain(DUCK_SPEC.depthDb), DUCK_SPEC.attackMs)
    }
  }

  /** True while at least one speech source holds the duck. */
  get ducked(): boolean {
    return this.refs > 0
  }

  /**
   * Starts a duck hold and returns the matching release. The release is
   * idempotent, so error paths and `finally` blocks can both call it; the
   * bus restores over 400 ms only when the last hold releases (rule 3).
   * Callers release immediately when speech fails to start (rule 6), which
   * restores well inside the 1-second window.
   */
  beginDuck(): () => void {
    this.refs += 1
    if (this.refs === 1) {
      if (this.enabled) this.adapter.rampTo(dbToGain(DUCK_SPEC.depthDb), DUCK_SPEC.attackMs)
      this.onEvent?.('audio.duck.start')
    }
    let released = false
    return () => {
      if (released) return
      released = true
      this.refs = Math.max(0, this.refs - 1)
      if (this.refs === 0) {
        // Restore even when disabled: the bus must never stay down.
        this.adapter.rampTo(1, DUCK_SPEC.releaseMs)
        this.onEvent?.('audio.duck.end')
      }
    }
  }
}

/**
 * Browser wiring: drives the ambient engine's duck GainNode and re-emits
 * the spec's client events on `window` (`audio.duck.start` / `.end`).
 * Created lazily by `getDuckController()`; tests construct their own
 * controller with a fake adapter instead.
 */
let shared: DuckController | null = null

/**
 * Whether the person lets cues duck the ambient bed. The stored value is the
 * answer; anything other than an explicit `false` ducks, because the sound
 * setting ships on and a missing or unreadable value must not silently take the
 * behaviour away.
 */
export function duckingEnabled(stored: unknown): boolean {
  return stored !== false
}

export async function getDuckController(): Promise<DuckController> {
  if (shared) return shared
  const { ambientEngine } = await import('./ambient-engine')
  // Ensure the engine graph (and with it the duck node) exists before the
  // controller can be asked to duck.
  const { getSharedAudioContext } = await import('./audio-graph')
  const ctx = await getSharedAudioContext()
  shared = new DuckController(
    {
      rampTo: (target, rampMs) => {
        const gain = ambientEngine.duckGain
        if (!gain) return
        const now = ctx.currentTime
        gain.gain.cancelScheduledValues(now)
        gain.gain.setValueAtTime(gain.gain.value, now)
        gain.gain.linearRampToValueAtTime(target, now + rampMs / 1000)
      },
    },
    {
      onEvent: (event) => {
        if (typeof window !== 'undefined') window.dispatchEvent(new CustomEvent(event))
      },
    },
  )
  // `ambient.ducking` is the switch (AMB-106 rule 4). It lives in the device
  // store, so read it here and follow every later change rather than capturing
  // the value once.
  const { readStoredSetting, SETTINGS_CHANGED_EVENT } = await import('./settings-store')
  shared.setEnabled(duckingEnabled(readStoredSetting<boolean>('ambient.ducking')))
  if (typeof window !== 'undefined') {
    window.addEventListener(SETTINGS_CHANGED_EVENT, (event) => {
      const id = (event as CustomEvent<{ id?: string }>).detail?.id
      if (id !== 'ambient.ducking' || !shared) return
      shared.setEnabled(duckingEnabled(readStoredSetting<boolean>('ambient.ducking')))
    })
  }
  return shared
}
