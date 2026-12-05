/**
 * @file files.ts
 * @description File handling rules shared by every platform (spec 25, PLAT-890..897).
 *
 * Pure, no I/O. Defensive parsing with size and nesting bounds, drop payload validation, picker fallback
 * order, relocation planning, temp file sweeping and export integrity. Nothing here reads a file: callers
 * pass sizes, names and bytes.
 */

export interface ParseBounds {
  maxBytes: number
  maxDepth: number
  maxKeys: number
}

/** Bounds for imported JSON (PLAT-893 rule 1, proposal). */
export const DEFAULT_PARSE_BOUNDS: ParseBounds = {
  maxBytes: 50 * 1024 * 1024,
  maxDepth: 64,
  maxKeys: 1_000_000,
}

export type SafeParseResult =
  | { ok: true; value: unknown }
  | { ok: false; reason: 'too_large' | 'too_deep' | 'too_many_keys' | 'invalid_json' | 'empty' }

/** UTF-8 length without Buffer. */
function byteLength(text: string): number {
  let n = 0
  for (const ch of text) {
    const cp = ch.codePointAt(0) ?? 0
    n += cp < 0x80 ? 1 : cp < 0x800 ? 2 : cp < 0x10000 ? 3 : 4
  }
  return n
}

/** Depth and key count of a parsed value, stopping early once a bound is crossed. */
function measure(value: unknown, bounds: ParseBounds): 'ok' | 'too_deep' | 'too_many_keys' {
  let keys = 0
  const stack: [unknown, number][] = [[value, 1]]
  while (stack.length > 0) {
    const [node, depth] = stack.pop() as [unknown, number]
    if (depth > bounds.maxDepth) return 'too_deep'
    if (Array.isArray(node)) {
      keys += node.length
      if (keys > bounds.maxKeys) return 'too_many_keys'
      for (const item of node) if (item && typeof item === 'object') stack.push([item, depth + 1])
    } else if (node && typeof node === 'object') {
      const entries = Object.values(node as Record<string, unknown>)
      keys += entries.length
      if (keys > bounds.maxKeys) return 'too_many_keys'
      for (const item of entries)
        if (item && typeof item === 'object') stack.push([item, depth + 1])
    }
  }
  return 'ok'
}

/**
 * Parse JSON text defensively. Size is checked before parsing; depth and key count after, iteratively, so a
 * hostile file cannot overflow the stack. Prototype-polluting keys are removed. Never throws.
 */
export function parseJsonSafely(
  text: string,
  bounds: ParseBounds = DEFAULT_PARSE_BOUNDS,
): SafeParseResult {
  if (text.trim() === '') return { ok: false, reason: 'empty' }
  if (text.length > bounds.maxBytes || byteLength(text) > bounds.maxBytes)
    return { ok: false, reason: 'too_large' }
  let value: unknown
  try {
    value = JSON.parse(text, (key, inner) =>
      key === '__proto__' || key === 'constructor' ? undefined : inner,
    )
  } catch {
    return { ok: false, reason: 'invalid_json' }
  }
  const verdict = measure(value, bounds)
  if (verdict !== 'ok') return { ok: false, reason: verdict }
  return { ok: true, value }
}

export interface DroppedItem {
  name: string
  type: string
  sizeBytes: number
}

export type DropRefusal =
  'locked' | 'read_only' | 'too_many' | 'unsupported_type' | 'too_large' | 'empty' | 'bad_name'

export interface DropLimits {
  maxFiles: number
  maxFileBytes: number
  allowedTypes: readonly string[]
  /** Extensions accepted when the OS reports no MIME type. */
  allowedExtensions: readonly string[]
}

export const DEFAULT_DROP_LIMITS: DropLimits = {
  maxFiles: 200,
  maxFileBytes: 100 * 1024 * 1024,
  allowedTypes: [
    'application/pdf',
    'application/json',
    'application/zip',
    'text/plain',
    'text/markdown',
    'text/csv',
  ],
  allowedExtensions: ['pdf', 'json', 'zip', 'txt', 'md', 'csv'],
}

export interface DropVerdict {
  accepted: DroppedItem[]
  refused: { name: string; reason: DropRefusal }[]
  /** Set when the whole drop is refused before any item is looked at. */
  blocked?: 'locked' | 'read_only'
}

/** Strip path parts and control characters so a hostile name cannot reach a path. Empty means unusable. */
export function cleanFileName(name: string): string {
  const base = name.split(/[\\/]/).pop() ?? ''
  return base
    .replace(/[\u0000-\u001f\u007f\u202a-\u202e\u2066-\u2069]/g, '')
    .trim()
    .replace(/^\.+/, '')
    .slice(0, 200)
}

function extensionOf(name: string): string {
  const i = name.lastIndexOf('.')
  return i > 0 ? name.slice(i + 1).toLowerCase() : ''
}

/** Validate a drop before accepting any of it (PLAT-895 rules 1 and 3). Names are cleaned, not trusted. */
export function validateDrop(
  items: readonly DroppedItem[],
  state: { locked: boolean; readOnly: boolean },
  limits: DropLimits = DEFAULT_DROP_LIMITS,
): DropVerdict {
  if (state.locked) return { accepted: [], refused: [], blocked: 'locked' }
  if (state.readOnly) return { accepted: [], refused: [], blocked: 'read_only' }
  const accepted: DroppedItem[] = []
  const refused: DropVerdict['refused'] = []
  items.forEach((item, index) => {
    const name = cleanFileName(item.name)
    if (name === '') return void refused.push({ name: `#${index + 1}`, reason: 'bad_name' })
    if (accepted.length >= limits.maxFiles) return void refused.push({ name, reason: 'too_many' })
    if (!Number.isFinite(item.sizeBytes) || item.sizeBytes <= 0)
      return void refused.push({ name, reason: 'empty' })
    const type = item.type.toLowerCase().split(';')[0]?.trim() ?? ''
    const typeOk =
      type === ''
        ? limits.allowedExtensions.includes(extensionOf(name))
        : limits.allowedTypes.includes(type)
    if (!typeOk) return void refused.push({ name, reason: 'unsupported_type' })
    if (item.sizeBytes > limits.maxFileBytes)
      return void refused.push({ name, reason: 'too_large' })
    accepted.push({ ...item, name })
  })
  return { accepted, refused }
}

export type PickerMethod = 'native_picker' | 'web_file_api' | 'drag_and_drop' | 'path_entry'

/** The next picker to offer after one failed (PLAT-891 rule 1). Null when nothing is left. */
export function nextPickerFallback(
  failed: readonly PickerMethod[],
  platform: 'web' | 'android' | 'ios' | 'desktop',
): PickerMethod | null {
  const order: PickerMethod[] =
    platform === 'desktop'
      ? ['native_picker', 'drag_and_drop', 'path_entry']
      : platform === 'web'
        ? ['web_file_api', 'drag_and_drop']
        : ['native_picker', 'web_file_api']
  return order.find((method) => !failed.includes(method)) ?? null
}

export type RelocationRefusal =
  'same_location' | 'not_enough_space' | 'removable_target' | 'sync_running' | 'unwritable'

export interface RelocationCheck {
  currentPath: string
  targetPath: string
  dataBytes: number
  targetFreeBytes: number | null
  targetRemovable: boolean
  targetWritable: boolean
  syncRunning: boolean
}

export type RelocationPlan =
  | {
      ok: true
      warnings: ('removable_disconnect' | 'free_space_unknown')[]
      steps: ('lock_store' | 'copy' | 'verify' | 'switch' | 'remove_old')[]
    }
  | { ok: false; reason: RelocationRefusal; shortfallBytes?: number }

/** Free space kept at the target after a move (proposal). */
export const RELOCATION_RESERVE_BYTES = 64 * 1024 * 1024

/**
 * Plan a data move. The store locks first so no write happens mid-move, the copy is verified before the
 * switch, and the old copy is removed last, so an interruption leaves a working store (PLAT-738, PLAT-892).
 */
export function planRelocation(check: RelocationCheck): RelocationPlan {
  if (check.currentPath === check.targetPath) return { ok: false, reason: 'same_location' }
  if (!check.targetWritable) return { ok: false, reason: 'unwritable' }
  if (check.syncRunning) return { ok: false, reason: 'sync_running' }
  if (check.targetFreeBytes !== null) {
    const need = check.dataBytes + RELOCATION_RESERVE_BYTES
    if (check.targetFreeBytes < need) {
      return { ok: false, reason: 'not_enough_space', shortfallBytes: need - check.targetFreeBytes }
    }
  }
  const warnings: ('removable_disconnect' | 'free_space_unknown')[] = []
  if (check.targetRemovable) warnings.push('removable_disconnect')
  if (check.targetFreeBytes === null) warnings.push('free_space_unknown')
  return { ok: true, warnings, steps: ['lock_store', 'copy', 'verify', 'switch', 'remove_old'] }
}

/** Crash leftovers older than this are removed on the next launch (PLAT-896 rule 2, proposal 24 h). */
export const TEMP_MAX_AGE_MS = 24 * 60 * 60 * 1000

export interface TempEntry {
  /** Path relative to the app temp root. */
  relPath: string
  modifiedAtMs: number
  inActiveOperation: boolean
}

/** Temp entries to delete now. Active operations and anything outside the scoped root are never touched. */
export function tempSweepList(entries: readonly TempEntry[], nowMs: number): string[] {
  return entries
    .filter((entry) => {
      if (entry.inActiveOperation) return false
      if (entry.relPath.startsWith('/') || entry.relPath.split(/[\\/]/).includes('..')) return false
      return nowMs - entry.modifiedAtMs >= TEMP_MAX_AGE_MS
    })
    .map((entry) => entry.relPath)
}

export interface ExportManifest {
  formatVersion: number
  files: { name: string; sizeBytes: number; checksum: string }[]
}

export type ExportVerdict =
  | { ok: true }
  | {
      ok: false
      reason: 'missing_file' | 'size_mismatch' | 'checksum_mismatch' | 'extra_file' | 'incomplete'
      name?: string
    }

/** Suffix a partial export carries until it is verified, so it is never mistaken for a finished one. */
export const INCOMPLETE_SUFFIX = '.incomplete'

/** Name an export gets while it is being written. */
export function incompleteName(finalName: string): string {
  return finalName.endsWith(INCOMPLETE_SUFFIX) ? finalName : `${finalName}${INCOMPLETE_SUFFIX}`
}

/** Verify what was written against the manifest before success is reported (PLAT-897 rule 1). */
export function verifyExport(
  manifest: ExportManifest,
  written: readonly { name: string; sizeBytes: number; checksum: string }[],
): ExportVerdict {
  const byName = new Map(written.map((file) => [file.name, file]))
  for (const expected of manifest.files) {
    const got = byName.get(expected.name)
    if (!got) return { ok: false, reason: 'missing_file', name: expected.name }
    if (got.name.endsWith(INCOMPLETE_SUFFIX))
      return { ok: false, reason: 'incomplete', name: got.name }
    if (got.sizeBytes !== expected.sizeBytes)
      return { ok: false, reason: 'size_mismatch', name: expected.name }
    if (got.checksum !== expected.checksum)
      return { ok: false, reason: 'checksum_mismatch', name: expected.name }
  }
  const known = new Set(manifest.files.map((file) => file.name))
  for (const file of written) {
    if (!known.has(file.name)) {
      return {
        ok: false,
        reason: file.name.endsWith(INCOMPLETE_SUFFIX) ? 'incomplete' : 'extra_file',
        name: file.name,
      }
    }
  }
  return { ok: true }
}
