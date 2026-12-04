/**
 * CPA-008: the capability audit. Every manifest permission and every native capability gets a row
 * saying what uses it and what would be lost without it, and a permission with no row fails the
 * release check (spec 17.11).
 */
export interface AuditRow {
  capability: string
  kind: 'permission' | 'native'
  usedBy: string
  removable: boolean
  removeBy: string | null
  lostWithout: string
}

/** The rows as they stand today, with the two that have no user marked removable. */
export const CAPABILITY_AUDIT: AuditRow[] = [
  {
    capability: 'storage',
    kind: 'permission',
    usedBy: 'capture.a11y.audit.storage',
    removable: false,
    removeBy: null,
    lostWithout: 'capture.a11y.audit.lostStorage',
  },
  {
    capability: 'alarms',
    kind: 'permission',
    usedBy: 'capture.a11y.audit.alarms',
    removable: false,
    removeBy: null,
    lostWithout: 'capture.a11y.audit.lostAlarms',
  },
  {
    capability: 'contextMenus',
    kind: 'permission',
    usedBy: 'capture.a11y.audit.contextMenus',
    removable: false,
    removeBy: null,
    lostWithout: 'capture.a11y.audit.lostContextMenus',
  },
  {
    capability: 'tabs',
    kind: 'permission',
    usedBy: 'capture.a11y.audit.tabs',
    removable: false,
    removeBy: null,
    lostWithout: 'capture.a11y.audit.lostTabs',
  },
  {
    capability: 'declarativeNetRequest',
    kind: 'permission',
    usedBy: 'capture.a11y.audit.blocking',
    removable: true,
    removeBy: 'when site access narrows to activeTab',
    lostWithout: 'capture.a11y.audit.lostBlocking',
  },
  {
    capability: 'declarativeNetRequestWithHostAccess',
    kind: 'permission',
    usedBy: 'capture.a11y.audit.ownOriginRules',
    removable: true,
    removeBy: 'when the rules move to our own origin only',
    lostWithout: 'capture.a11y.audit.lostOwnOrigin',
  },
  {
    capability: 'scripting',
    kind: 'permission',
    usedBy: 'capture.a11y.audit.scripting',
    removable: false,
    removeBy: null,
    lostWithout: 'capture.a11y.audit.lostScripting',
  },
  {
    capability: 'webNavigation',
    kind: 'permission',
    usedBy: 'capture.a11y.audit.navigation',
    removable: false,
    removeBy: null,
    lostWithout: 'capture.a11y.audit.lostNavigation',
  },
  {
    capability: 'http:default',
    kind: 'native',
    usedBy: 'capture.a11y.audit.localBackend',
    removable: true,
    removeBy: 'when the shell narrows to loopback only',
    lostWithout: 'capture.a11y.audit.lostBackend',
  },
  {
    capability: 'fs:allow-write-file',
    kind: 'native',
    usedBy: 'capture.a11y.audit.saveFile',
    removable: false,
    removeBy: null,
    lostWithout: 'capture.a11y.audit.lostSaveFile',
  },
]

/** Rule 5: a permission without a row fails the release check. */
export function missingRows(
  permissions: readonly string[],
  rows: readonly AuditRow[] = CAPABILITY_AUDIT,
): string[] {
  const known = new Set(
    rows.filter((row) => row.kind === 'permission').map((row) => row.capability),
  )
  return permissions.filter((permission) => !known.has(permission))
}

export function releaseCheck(
  permissions: readonly string[],
  rows: readonly AuditRow[] = CAPABILITY_AUDIT,
): { pass: boolean; missing: string[]; removable: string[] } {
  const missing = missingRows(permissions, rows)
  return {
    pass: missing.length === 0,
    missing,
    removable: rows.filter((row) => row.removable).map((row) => row.capability),
  }
}

/** Rule 2: a removable permission carries the date it is due to go. */
export function removableWithDates(): { capability: string; removeBy: string | null }[] {
  return CAPABILITY_AUDIT.filter((row) => row.removable).map((row) => ({
    capability: row.capability,
    removeBy: row.removeBy,
  }))
}
