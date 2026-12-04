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

/**
 * Everything a workspace holds that the file may be built from, including the parts it must never
 * carry. The builder takes the whole snapshot and drops the secrets itself, so the stripping is one
 * function with one test rather than a promise each route keeps on its own.
 */
export interface CaptureSettingsSnapshot {
  preferences?: Record<string, string> | null
  templates?: unknown[] | null
  destinationDefaults?: Record<string, string> | null
  shortcuts?: Record<string, string> | null
  /** Never written to the file: the address, its aliases, the sender lists, tokens and passphrases. */
  captureAddress?: string | null
  aliases?: unknown
  senderLists?: unknown
  pairingToken?: string | null
  syncPassphrase?: string | null
  tokens?: unknown
}

/** The file itself: the four groups, a version and the day it was made. */
export interface TransferFile {
  version: number
  exportedAt: string
  preferences: Record<string, string>
  templates: unknown[]
  destinationDefaults: Record<string, string>
  shortcuts: Record<string, string>
}

/** Every forbidden key name found anywhere in a value, at any depth. */
export function forbiddenKeysIn(value: unknown): string[] {
  const found = new Set<string>()
  const walk = (node: unknown): void => {
    if (node === null || typeof node !== 'object') return
    if (Array.isArray(node)) {
      for (const entry of node) walk(entry)
      return
    }
    for (const [key, entry] of Object.entries(node as Record<string, unknown>)) {
      if ((TRANSFER_FORBIDDEN_KEYS as readonly string[]).includes(key)) found.add(key)
      walk(entry)
    }
  }
  walk(value)
  return [...found]
}

/**
 * The export: the four allowed groups, the file name from the learner's local date, and the byte
 * count the 256 KB limit is checked against. A group the snapshot does not hold is written empty
 * rather than dropped, so an import of an empty group clears it deliberately instead of leaving an
 * old value behind.
 */
export function buildTransferFile(
  snapshot: CaptureSettingsSnapshot,
  localDate: string,
  exportedAt: string = new Date().toISOString(),
): {
  file: TransferFile
  fileName: string
  json: string
  byteSize: number
  tooLarge: { refused: boolean; message: string }
  dropped: string[]
} {
  const file: TransferFile = {
    version: CAPTURE_SETTINGS_VERSION,
    exportedAt,
    preferences: { ...(snapshot.preferences ?? {}) },
    templates: Array.isArray(snapshot.templates) ? snapshot.templates : [],
    destinationDefaults: { ...(snapshot.destinationDefaults ?? {}) },
    shortcuts: { ...(snapshot.shortcuts ?? {}) },
  }
  const dropped: string[] = []
  for (const key of [
    'captureAddress',
    'aliases',
    'senderLists',
    'pairingToken',
    'syncPassphrase',
    'tokens',
  ] as const) {
    if (snapshot[key] !== undefined && snapshot[key] !== null) dropped.push(key)
  }
  const json = JSON.stringify(file, null, 2)
  const byteSize = new TextEncoder().encode(json).byteLength
  return {
    file,
    fileName: transferFileName(localDate),
    json,
    byteSize,
    tooLarge: tooLargeForTransfer(byteSize),
    dropped,
  }
}

/**
 * The import side of the same file: the byte limit first (a file too large is never parsed), then
 * the version, then the groups. Unknown keys are ignored and listed, and nothing is applied here.
 */
export function parseTransferFile(text: string): {
  ok: boolean
  refusal: string | null
  file: TransferFile | null
  migrate: boolean
  unknown: string[]
  byteSize: number
} {
  const byteSize = new TextEncoder().encode(text).byteLength
  const size = tooLargeForTransfer(byteSize)
  if (size.refused)
    return { ok: false, refusal: size.message, file: null, migrate: false, unknown: [], byteSize }
  let parsed: unknown
  try {
    parsed = JSON.parse(text)
  } catch {
    return {
      ok: false,
      refusal: 'capture settings file is not valid JSON',
      file: null,
      migrate: false,
      unknown: [],
      byteSize,
    }
  }
  if (parsed === null || typeof parsed !== 'object' || Array.isArray(parsed)) {
    return {
      ok: false,
      refusal: 'capture settings file is not an object',
      file: null,
      migrate: false,
      unknown: [],
      byteSize,
    }
  }
  const raw = parsed as Record<string, unknown>
  const version = typeof raw.version === 'number' ? raw.version : CAPTURE_SETTINGS_VERSION
  const check = versionCheck(version)
  if (!check.accepted) {
    return { ok: false, refusal: check.message, file: null, migrate: false, unknown: [], byteSize }
  }
  const group = (key: string): Record<string, string> => {
    const value = raw[key]
    if (value === null || typeof value !== 'object' || Array.isArray(value)) return {}
    const out: Record<string, string> = {}
    for (const [name, entry] of Object.entries(value as Record<string, unknown>)) {
      if (typeof entry === 'string') out[name] = entry
    }
    return out
  }
  const unknown = Object.keys(raw).filter(
    (key) => !['version', 'exportedAt', ...TRANSFER_ALLOWED_KEYS].includes(key),
  )
  return {
    ok: true,
    refusal: null,
    migrate: check.migrate,
    unknown,
    byteSize,
    file: {
      version,
      exportedAt: typeof raw.exportedAt === 'string' ? raw.exportedAt : '',
      preferences: group('preferences'),
      templates: Array.isArray(raw.templates) ? (raw.templates as unknown[]) : [],
      destinationDefaults: group('destinationDefaults'),
      shortcuts: group('shortcuts'),
    },
  }
}

/**
 * The preview and the apply over the flat map the file carries inside `preferences` — the device's
 * own choices (per-surface defaults, audio retention, the notification switch), keyed like
 * `defaults.share.mode`. These are separate from `previewImport`/`applyImport`, which work a group
 * at a time: a group is replaced whole, a device preference is one key.
 */
export function previewPreferences(
  current: Record<string, string>,
  incoming: Record<string, string>,
): { changes: { key: string; from: string; to: string }[]; applied: false } {
  const changes: { key: string; from: string; to: string }[] = []
  for (const key of Object.keys(incoming)) {
    if (current[key] !== incoming[key])
      changes.push({ key, from: current[key] ?? '', to: incoming[key] })
  }
  return { changes, applied: false }
}

/** Apply replaces only the accepted keys, and only keys the file actually carries. */
export function applyPreferences(
  current: Record<string, string>,
  incoming: Record<string, string>,
  accepted: string[],
): { values: Record<string, string>; replaced: string[] } {
  const values = { ...current }
  const replaced: string[] = []
  for (const key of accepted) {
    if (incoming[key] === undefined) continue
    values[key] = incoming[key]
    replaced.push(key)
  }
  return { values, replaced }
}

/** The keys in the file that this build has no vocabulary for: ignored, and listed for the reader. */
export function unknownPreferenceKeys(incoming: Record<string, string>, known: string[]): string[] {
  const vocabulary = new Set(known)
  return Object.keys(incoming).filter((key) => !vocabulary.has(key))
}
