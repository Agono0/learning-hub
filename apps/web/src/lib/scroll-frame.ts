/**
 * One scroll write per animation frame (LDG-008 rule 6).
 *
 * A scroll event fires many times per frame on a fast flick, and each handler that writes state
 * re-renders the list. Coalescing to one write per frame keeps a hundred scroll events down to at most
 * sixty renders, which is what a browser can actually paint.
 *
 * The scheduler is injectable so a test can drive frames by hand instead of waiting for a real one.
 */

/** What the caller needs to know about the coalescer. */
export interface FrameWriter {
  /** Record the newest value; it is written once, on the next frame. */
  push: (value: number) => void
  /** Write the newest value now (a test's stand-in for a frame). */
  flush: () => void
  /** True when a value is waiting for a frame. */
  pending: () => boolean
  /** Drop anything waiting, for an unmount. */
  dispose: () => void
}

/** The two scheduler calls the coalescer uses; both default to the browser's. */
export interface FrameWriterOptions {
  requestFrame?: (callback: () => void) => unknown
  cancelFrame?: (handle: unknown) => void
}

export function createFrameWriter(
  write: (value: number) => void,
  options: FrameWriterOptions = {},
): FrameWriter {
  const requestFrame =
    options.requestFrame ??
    (typeof requestAnimationFrame === 'function'
      ? (cb: () => void) => requestAnimationFrame(cb)
      : null)
  const cancelFrame =
    options.cancelFrame ??
    (typeof cancelAnimationFrame === 'function'
      ? (h: unknown) => cancelAnimationFrame(h as number)
      : null)

  let handle: unknown = null
  let latest = 0
  let waiting = false

  const flush = (): void => {
    if (!waiting) return
    waiting = false
    handle = null
    write(latest)
  }

  return {
    push(value: number): void {
      latest = value
      if (waiting) return
      waiting = true
      // No frame scheduler (an old engine or a test without one): write straight through, which is
      // slower but never loses the scroll position.
      if (requestFrame === null) {
        flush()
        return
      }
      handle = requestFrame(flush)
    },
    flush,
    pending: () => waiting,
    dispose(): void {
      if (handle !== null && cancelFrame !== null) cancelFrame(handle)
      handle = null
      waiting = false
    },
  }
}
