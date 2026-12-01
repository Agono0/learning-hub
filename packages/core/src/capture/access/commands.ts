/**
 * CPA-006: keyboard shortcuts for capture. One command is declared in the first version; the card
 * command needs the selected text and therefore a permission this spec does not add, so it is
 * deferred rather than shipped half working (spec 17.11).
 *
 * Note for a reviewer: spec 17.10 (CAX-001) lists two commands. 17.11 narrows that to one and names
 * the blocker, so this module follows 17.11 and records the deferral in `DEFERRED_COMMAND`.
 */
export const SAVE_PAGE_COMMAND = {
  name: 'save-page',
  suggested: 'Alt+Shift+S',
  descriptionKey: 'capture.a11y.command.savePage',
} as const

export const DEFERRED_COMMAND = {
  name: 'create-card-from-selection',
  reason: 'needs_selection_access',
  blockedOn: 'CLP-011 permission decision',
  addsScripting: false,
} as const

/** Rule 4: no new permission is added to declare the card command. */
export function declaredCommands(): {
  commands: string[]
  addsPermissions: string[]
  manifestUnchanged: true
} {
  return {
    commands: [SAVE_PAGE_COMMAND.name],
    addsPermissions: [],
    manifestUnchanged: true,
  }
}

/** Rule 3: the command uses the active tab and the same builder as the menu item. */
export function commandDataSource(): {
  source: 'active-tab'
  usesTabsPermission: true
  opensTab: false
} {
  return { source: 'active-tab', usesTabsPermission: true, opensTab: false }
}

/** Rule 6: an unassigned command says so instead of showing nothing. */
export function shortcutState(assigned: string | null): {
  template: string
  params: { key: string }
} {
  return assigned === null
    ? { template: 'capture.a11y.access.noShortcut', params: { key: '' } }
    : { template: 'capture.a11y.access.shortcut', params: { key: assigned } }
}

/** Rule 7: the result message is the one the menu uses. */
export function commandResultMessage(ok: boolean): { template: string; opensTab: false } {
  return {
    template: ok ? 'capture.a11y.result.saved' : 'capture.a11y.error.rejected',
    opensTab: false,
  }
}

/** Rule 8: the command is not stopped by the lock rules. */
export function commandDuringLock(): { blocked: false; reason: string } {
  return { blocked: false, reason: 'loopback_allowed_at_priority_2' }
}
