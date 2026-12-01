/**
 * @file index.ts
 * @description File handling and handoff rules (spec 25, PLAT-204, PLAT-244..246).
 *
 * Pure, no I/O. Pickers request the narrowest access (PLAT-244 rule 2), imports are atomic:
 * a failed import changes nothing (PLAT-246 rule 2).
 */

/** Every platform uses its native picker; no custom file browsers in v1 (PLAT-244 rule 1). */
export const PICKER_PER_PLATFORM = {
  android: 'document-picker',
  ios: 'document-picker',
  desktop: 'open-dialog',
  web: 'file-input',
} as const

export function customFileBrowser(): false {
  return false
}

/** Picked files are copied into app storage before use (PLAT-244 rule 3). */
export function pickedFileUsage(): 'copy-into-app-storage' {
  return 'copy-into-app-storage'
}

/** A vanished source file surfaces a named error with a re-pick action (PLAT-244 rule 4). */
export function vanishedSourceSurface(): 'named-error-with-repick' {
  return 'named-error-with-repick'
}

/**
 * Export names are safe on every supported filesystem: no Windows-forbidden characters,
 * length capped at 100, NFC Unicode, non-ASCII preserved (PLAT-245 rules 2-3).
 */
export const EXPORT_NAME_MAX_LENGTH = 100
const WINDOWS_FORBIDDEN = /[<>:"/\\|?*\u0000-\u001f]/g

export function sanitizeExportName(name: string): string {
  const nfc = name.normalize('NFC')
  const cleaned = nfc.replace(WINDOWS_FORBIDDEN, '-')
  return cleaned.slice(0, EXPORT_NAME_MAX_LENGTH)
}

/** Exports carry an ISO date in the default name (PLAT-245 rule 4). */
export function defaultExportName(base: string, date: Date): string {
  const iso = date.toISOString().slice(0, 10)
  return sanitizeExportName(`${base}-${iso}`)
}

/** Every import validates before any write; a failed import changes nothing (PLAT-246). */
export interface ImportValidation {
  formatVersionOk: boolean
  schemaOk: boolean
  sizeOk: boolean
}

export function importAllowed(v: ImportValidation): boolean {
  return v.formatVersionOk && v.schemaOk && v.sizeOk
}

export function failedImportChangesState(): false {
  return false
}

/** A newer format version fails with an update-required message (PLAT-246 rule 4). */
export function newerFormatSurface(): 'update-required' {
  return 'update-required'
}

/** Apple Handoff is out of scope; continuity comes through sync state (PLAT-204 rule 1). */
export function appleHandoffInScope(): false {
  return false
}

/** The nearby handoff offer is a passive row, never a notification (PLAT-204 rule 3). */
export function handoffOfferStyle(): 'passive-row' {
  return 'passive-row'
}

/** Handoff transfers the item reference only; content arrives through sync (PLAT-204 rule 4). */
export function handoffPayload(): 'item-reference-only' {
  return 'item-reference-only'
}
