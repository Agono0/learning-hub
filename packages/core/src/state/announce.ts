/**
 * What a screen reader hears when a setting changes (BIN-004).
 *
 * A switch that changes silently leaves a reader unsure whether it took. The change is announced
 * politely, with the feature and its new state, and it is not announced twice when the same value is
 * set again.
 *
 * What it does not do: it does not speak. It returns the message and its politeness.
 */

/** How urgent an announcement is; a setting change is never urgent enough to interrupt. */
export type Politeness = 'polite' | 'assertive'

/** The announcement for one change. */
export interface ChangeAnnouncement {
  key: string
  params: { label: string; state: string }
  politeness: Politeness
}

/**
 * Announce a change, or nothing when the value did not change (rules 1 to 3).
 *
 * Polite always: interrupting a reader mid sentence for a toggle is worse than a beat of delay.
 * `previous` equal to `next` means nothing happened, and announcing "On" again would be the double
 * announcement rule 3 forbids.
 */
export function changeAnnouncement(opts: {
  label: string
  previous: string
  next: string
}): ChangeAnnouncement | null {
  if (opts.previous === opts.next) return null
  return {
    key: 'a16.state.changed',
    params: { label: opts.label, state: opts.next },
    politeness: 'polite',
  }
}
