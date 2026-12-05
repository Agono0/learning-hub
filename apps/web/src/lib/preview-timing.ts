/**
 * Hover preview timing (spec 05 KNW-571). Hover opens after 400 ms, leaving closes after 200 ms,
 * touch uses a long press, only one card is open at a time, Escape closes at once and a drag opens
 * nothing. Fades are dropped when the person asks for reduced motion.
 *
 * The clock and the timers are injected, so every rule here is unit-testable without a browser and
 * the same logic drives the card.
 */
export const PREVIEW_OPEN_MS = 400
export const PREVIEW_CLOSE_MS = 200
export const PREVIEW_LONG_PRESS_MS = 500
/** The fade the card uses unless reduced motion is on (KNW-571 rule 8). */
export const PREVIEW_FADE_MS = 120

export interface PreviewClock {
  setTimer(fn: () => void, ms: number): unknown
  clearTimer(handle: unknown): void
}

export interface PreviewTimingOptions {
  clock: PreviewClock
  openMs?: number
  closeMs?: number
  longPressMs?: number
  reducedMotion?: boolean
  /** Called with the id that should be open, or null when nothing should be. */
  onChange: (openId: string | null) => void
}

export class PreviewTiming {
  private open: string | null = null
  private pending: { id: string | null; handle: unknown } | null = null
  private dragging = false
  private readonly clock: PreviewClock
  private readonly onChange: (openId: string | null) => void
  private readonly openMs: number
  private readonly closeMs: number
  private readonly longPressMs: number
  private readonly reducedMotion: boolean

  constructor(options: PreviewTimingOptions) {
    this.clock = options.clock
    this.onChange = options.onChange
    this.openMs = options.openMs ?? PREVIEW_OPEN_MS
    this.closeMs = options.closeMs ?? PREVIEW_CLOSE_MS
    this.longPressMs = options.longPressMs ?? PREVIEW_LONG_PRESS_MS
    this.reducedMotion = options.reducedMotion ?? false
  }

  /** The card that should be on screen right now. */
  get openId(): string | null {
    return this.open
  }

  /** The fade duration for the card: zero when reduced motion is on (KNW-571 rule 8). */
  get fadeMs(): number {
    return this.reducedMotion ? 0 : PREVIEW_FADE_MS
  }

  /** A pointer rests on a link: open after the delay, replacing whatever was open. */
  hover(id: string): void {
    if (this.dragging || id === this.open) return this.cancel()
    this.schedule(id, this.openMs)
  }

  /** A touch starts: open after the long press delay (KNW-571 rule 3). */
  press(id: string): void {
    if (this.dragging) return
    this.schedule(id, this.longPressMs)
  }

  /** A touch ends before the long press lands: nothing opens. */
  release(): void {
    if (this.pending && this.open === null) this.cancel()
  }

  /** The pointer left: close after the short delay, so moving between links does not flicker. */
  leave(): void {
    if (this.pending?.id === null) return
    this.schedule(null, this.closeMs)
  }

  /** Escape closes at once (KNW-571 rule 6). */
  escape(): void {
    this.cancel()
    this.setOpen(null)
  }

  /** A drag opens nothing and closes what is open (KNW-571 rule 7). */
  setDragging(dragging: boolean): void {
    this.dragging = dragging
    if (dragging) this.escape()
  }

  /** Drop a pending open or close without changing what is on screen. */
  cancel(): void {
    if (!this.pending) return
    this.clock.clearTimer(this.pending.handle)
    this.pending = null
  }

  /** Stop everything, for unmount. */
  dispose(): void {
    this.cancel()
    this.open = null
  }

  private schedule(id: string | null, ms: number): void {
    this.cancel()
    const handle = this.clock.setTimer(() => {
      this.pending = null
      this.setOpen(id)
    }, ms)
    this.pending = { id, handle }
  }

  private setOpen(id: string | null): void {
    if (this.open === id) return
    this.open = id
    this.onChange(id)
  }
}
