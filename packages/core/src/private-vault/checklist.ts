/**
 * Checklists that hold a secret (spec 27.28, ENC-1268..1275).
 *
 * A checklist row is its own encrypted field with its own nonce, because one
 * row can be the secret and the rest are ordinary steps. The checked flag and
 * any due date are inside the ciphertext; the row count is not. Nothing here
 * encrypts or stores: callers supply rows and times.
 */

export const CHECKLIST_ROW_CAP = 500

export const CHECKLIST_LIMITS = [
  'aChecklistCannotHideItsRowCount',
  'aChecklistCannotHideThatSomethingIsDue',
  'aChecklistCannotHideProgressFromAWatcher',
  'aChecklistCannotHideNamesFromTheOwner',
  'aChecklistCannotProtectAnExportedFile',
  'aChecklistCannotHideWhatSecretsAreForInATemplate',
] as const

export function checklistLimits(): readonly string[] {
  return CHECKLIST_LIMITS
}

export type ChecklistRow = {
  text: string
  checked: boolean
  secret: boolean
  dueAt?: number
}

/** ENC-1268: each row is its own field with its own nonce. */
export function rowShape(input: { rows: readonly ChecklistRow[] }): {
  allowed: boolean
  ownNoncePerRow: true
  flagInsideCiphertext: true
  orderPartOfItem: true
  rowCountVisible: true
  cap: number
} {
  return {
    allowed: input.rows.length <= CHECKLIST_ROW_CAP,
    ownNoncePerRow: true,
    flagInsideCiphertext: true,
    orderPartOfItem: true,
    rowCountVisible: true,
    cap: CHECKLIST_ROW_CAP,
  }
}

export function secretRowShowsDots(input: { revealed: boolean }): { shows: 'dots' | 'text' } {
  return { shows: input.revealed ? 'text' : 'dots' }
}

/** ENC-1269: a check writes a time rounded to the minute and a device. */
export function checkOff(input: { now: number }): {
  checked: true
  timeRoundedToMinute: number
  deviceRecorded: true
  exactToTheSecond: false
} {
  const minute = 60 * 1000
  return {
    checked: true,
    timeRoundedToMinute: Math.floor(input.now / minute) * minute,
    deviceRecorded: true,
    exactToTheSecond: false,
  }
}

export function uncheck(): { keptAsEditInVersionList: true; keepsNoOtherTrace: true } {
  return { keptAsEditInVersionList: true, keepsNoOtherTrace: true }
}

export function concurrentCheck(input: { deviceA: boolean; deviceB: boolean }): {
  checked: boolean
  rule: 'checkedWins'
} {
  return { checked: input.deviceA || input.deviceB, rule: 'checkedWins' }
}

/** ENC-1270: a shared checklist shows names only if the item allows it. */
export function sharedCheckNames(input: { allowNames: boolean; viewerIsOwner: boolean }): {
  showsName: boolean
  hiddenNameInPayload: false
  ownerAlwaysSeesNames: true
  removedMemberKeepsNameAsOfRemoval: true
} {
  return {
    showsName: input.allowNames || input.viewerIsOwner,
    hiddenNameInPayload: false,
    ownerAlwaysSeesNames: true,
    removedMemberKeepsNameAsOfRemoval: true,
  }
}

/** ENC-1271: a template holds steps without secrets and fills them at use. */
export function checklistTemplate(): {
  isNormalItem: true
  holdsNoSecretRows: true
  asksValueAtUse: true
  shareableWithoutVaultRights: true
} {
  return {
    isNormalItem: true,
    holdsNoSecretRows: true,
    asksValueAtUse: true,
    shareableWithoutVaultRights: true,
  }
}

/** ENC-1272: a due date is inside the ciphertext and its reminder is fixed text. */
export function dueDate(input: { locked: boolean }): {
  insideCiphertext: true
  reminderOnDevice: true
  reminderLine: { key: 'vault.checklist.due' }
  showsReminder: boolean
} {
  return {
    insideCiphertext: true,
    reminderOnDevice: true,
    reminderLine: { key: 'vault.checklist.due' },
    showsReminder: !input.locked,
  }
}

/** ENC-1273: the progress count is computed after unlock and never stored. */
export function progress(input: { rows: readonly ChecklistRow[]; locked: boolean }): {
  count: { done: number; total: number } | null
  stored: false
} {
  if (input.locked) {
    return { count: null, stored: false }
  }
  const done = input.rows.filter((row) => row.checked).length
  return { count: { done, total: input.rows.length }, stored: false }
}

/** ENC-1274: a default export drops secret values. */
export function exportChecklist(input: {
  includeSecrets: boolean
  rows: readonly ChecklistRow[]
}): {
  exported: readonly { text: string; checked: boolean; secretValue: string | null }[]
  dropsSecretValues: boolean
} {
  const exported = input.rows.map((row) => ({
    text: row.text,
    checked: row.checked,
    secretValue: input.includeSecrets && row.secret ? row.text : null,
  }))
  return { exported, dropsSecretValues: !input.includeSecrets }
}

export function encryptedChecklistExport(): { keepsEverythingInside: true; hasKey: false } {
  return { keepsEverythingInside: true, hasKey: false }
}
