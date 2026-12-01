/**
 * Capture settings import and export (spec 17.07, CST-010).
 *
 * The capture settings file is small and separate from the whole backup: preferences, templates,
 * destination defaults and shortcut choices, and never the capture address, tokens, sender lists, the
 * pairing token or the sync passphrase. The limit is 256 KB and the message names it. Import has two
 * modes and no default, a preview that changes nothing and an apply that replaces only the keys the
 * person accepted. A newer file version is refused by name, an older one is migrated, and unknown
 * keys are ignored and listed.
 */

export const CAPTURE_SETTINGS_MAX_BYTES = 256 * 1024
export const CAPTURE_SETTINGS_VERSION = 2

/** What the file may carry and what it must never carry (rule 5). */
export const TRANSFER_ALLOWED_KEYS = [
  'preferences',
  'templates',
  'destinationDefaults',
  'shortcuts',
] as const

export const TRANSFER_FORBIDDEN_KEYS = [
  'captureAddress',
  'pairingToken',
  'senderLists',
  'syncPassphrase',
  'tokens',
] as const

/** The file name uses the learner's local date, not UTC (rule 5). */
export function transferFileName(localDate: string): string {
  return `learning-hub-capture-settings-${localDate}.json`
}

/** The 256 KB limit, with the message naming it (rule 6). */
export function tooLargeForTransfer(byteSize: number): { refused: boolean; message: string } {
  return {
    refused: byteSize > CAPTURE_SETTINGS_MAX_BYTES,
    message: 'capture settings file exceeds 256 KB',
  }
}

/** No default mode: the request says preview or apply (rule 7). */
export function importMode(requested: string | null): {
  mode: 'preview' | 'apply' | null
  refused: boolean
} {
  if (requested === 'preview' || requested === 'apply') return { mode: requested, refused: false }
  return { mode: null, refused: true }
}

/** A preview lists what would change and changes nothing (rule 7). */
export function previewImport(
  current: Record<string, string>,
  incoming: Record<string, string>,
): { changes: { key: string; from: string; to: string }[]; applied: false; unknown: string[] } {
  const changes: { key: string; from: string; to: string }[] = []
  const unknown: string[] = []
  for (const key of Object.keys(incoming)) {
    if (!(TRANSFER_ALLOWED_KEYS as readonly string[]).includes(key)) {
      unknown.push(key)
      continue
    }
    if (current[key] !== incoming[key])
      changes.push({ key, from: current[key] ?? '', to: incoming[key] })
  }
  return { changes, applied: false, unknown }
}

/** Apply replaces only the accepted keys (rule 7). */
export function applyImport(
  current: Record<string, string>,
  incoming: Record<string, string>,
  accepted: string[],
): { values: Record<string, string>; replaced: string[] } {
  const values = { ...current }
  const replaced: string[] = []
  for (const key of accepted) {
    if (!(TRANSFER_ALLOWED_KEYS as readonly string[]).includes(key)) continue
    if (incoming[key] === undefined) continue
    values[key] = incoming[key]
    replaced.push(key)
  }
  return { values, replaced }
}

/** A newer file is refused by name, an older one is migrated (rule 8). */
export function versionCheck(
  fileVersion: number,
  appVersion: number = CAPTURE_SETTINGS_VERSION,
): { accepted: boolean; message: string | null; migrate: boolean } {
  if (fileVersion > appVersion) {
    return {
      accepted: false,
      message: `This file was made by a newer version of Learning HUB (file ${fileVersion}, app ${appVersion}). Update the app to import it.`,
      migrate: false,
    }
  }
  return { accepted: true, message: null, migrate: fileVersion < appVersion }
}

/** A plain file is allowed because it holds no secrets, and a passphrase is never stored (rule 9). */
export function transferEnvelope(encrypted: boolean): {
  plainAllowed: true
  storesPassphrase: false
  usesSyncEnvelope: boolean
} {
  return { plainAllowed: true, storesPassphrase: false, usesSyncEnvelope: encrypted }
}
