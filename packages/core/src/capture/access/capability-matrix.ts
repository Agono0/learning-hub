/**
 * CPA-004: what still works without site access. Capture reads no page content at all, so it keeps
 * working; blocking is the only feature that needs all sites (spec 17.11).
 */
export interface PermissionState {
  allSites: boolean
  loopback: boolean
}

export interface CapabilityRow {
  feature: string
  works: boolean
  needsAllSites: boolean
  /**
   * The sentence for this state, or null when no sentence the catalogs carry is true for it. A row
   * that says a feature is off must not print the sentence that says it works.
   */
  template: string | null
}

/** Rules 6 and 7: one row per feature with a state word, and blocking named as the only loss. */
export function capabilityRows(state: PermissionState): CapabilityRow[] {
  return [
    {
      feature: 'capture',
      works: true,
      needsAllSites: false,
      template: 'capture.a11y.access.captureWorks',
    },
    {
      feature: 'blocking',
      works: state.allSites,
      needsAllSites: true,
      template: state.allSites
        ? 'capture.a11y.access.blockingOn'
        : 'capture.a11y.access.blockingOff',
    },
    {
      // Pairing needs the loopback host permission the install grants. The catalogs carry one
      // pairing sentence and it says pairing works, so when loopback is missing the row says so in
      // its state word and carries no sentence: the sentence that exists would contradict it.
      feature: 'pairing',
      works: state.loopback,
      needsAllSites: false,
      template: state.loopback ? 'capture.a11y.access.pairingWorks' : null,
    },
  ]
}

/** Rule 8: the first run screen names what works with no access at all. */
export function firstRunList(): { lines: string[]; needsPageAccess: false } {
  return {
    lines: ['capture.a11y.access.firstRun.capture', 'capture.a11y.access.firstRun.pairing'],
    needsPageAccess: false,
  }
}

/** Rule 5: the lock rules allow loopback, so capture keeps working during a focus lock. */
export function captureDuringLock(): { allowed: true; reason: string } {
  return { allowed: true, reason: 'loopback_allowed_at_priority_2' }
}

/** Rule 4: the menu items exist on every page, and an unsupported page ends in a null request. */
export function menuItems(): { id: string; contexts: string[] }[] {
  return [
    { id: 'lh-save-reader', contexts: ['page', 'link'] },
    { id: 'lh-create-card', contexts: ['selection'] },
  ]
}
