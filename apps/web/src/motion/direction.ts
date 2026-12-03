/**
 * Text direction for motion decisions.
 *
 * Motion that travels sideways must mirror: in Arabic the card that leaves to the left in
 * English has to leave to the right, or the interface reads backwards. Vertical travel is
 * direction-neutral and needs nothing here.
 *
 * `document.documentElement.dir` is the single source of truth — `LocaleBootstrap` sets it
 * from the active locale before first paint, and components that need a prop-level answer
 * already take `dir`. Reading it is a client-only concern: every caller is a client
 * component whose animated subtree never renders on the server (the SSR rule keeps those
 * views at their final state).
 */

/** The document's resolved text direction. Server-side renders answer LTR. */
export function isRtlDocument(): boolean {
  return typeof document !== 'undefined' && document.documentElement.dir === 'rtl'
}

export interface TurnOffsets {
  /** Where the incoming face starts. */
  enter: number
  /** Where the outgoing face goes. */
  exit: number
}

/**
 * The Turn's horizontal offsets: the outgoing face leaves along the same axis the incoming
 * face arrives on. LTR arrives from the right and leaves to the left; RTL mirrors both.
 */
export function turnOffsets(rtl: boolean): TurnOffsets {
  return rtl ? { enter: -16, exit: 16 } : { enter: 16, exit: -16 }
}
