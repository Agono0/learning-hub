/**
 * The export manifest: the first file in every archive, readable on its own.
 *
 * Spec XAR-001 asks for a document that says what an export contains, what it
 * leaves out and why, with a count and a content hash per included type, so a
 * person (or a restore) can judge the archive without opening the rest. XAR-005
 * compares those numbers after a restore. XAR-003's async job, hosted storage
 * and expiring link are NOT part of this slice; the manifest is built locally
 * and the route streams the archive, which is why `partial` exists: a failed
 * or limited export still writes a manifest that says what is missing.
 */
import { contentFingerprint, fnv1a64 } from './hash'

/** Marker that tells our reader this zip is a Learning HUB notes archive. */
export const NOTES_ARCHIVE_FORMAT = 'learning-hub-notes-archive'

/**
 * Format version of the archive layout. Bump it when the payload shape
 * changes; `readNotesArchive` refuses a newer version and upgrades older ones.
 */
export const NOTES_ARCHIVE_FORMAT_VERSION = 1

/** Name of the manifest entry, first in the archive's central directory. */
export const MANIFEST_ENTRY = 'manifest.json'

/** One included object type: how many rows, and a fingerprint of their content. */
export interface ManifestTypeEntry {
  /** Table or logical type name, e.g. "notes", "note_links", "note_bullets". */
  type: string
  count: number
  hash: string
}

/** One type that is deliberately not in the archive, with the reason a person can read. */
export interface ManifestExcludedType {
  type: string
  reason: string
}

export interface ManifestScope {
  /** "workspace" exports every note; "note" exports one note and its own children. */
  kind: 'workspace' | 'note'
  /** Present when kind is "note". */
  noteId?: number
  /** The note title at export time, so a scoped archive is self-describing. */
  title?: string
}

export interface ManifestAttachment {
  /** Path inside the archive ("attachments/diagram.png"). */
  path: string
  byteSize: number
  hash: string
}

export interface NotesExportManifest {
  format: typeof NOTES_ARCHIVE_FORMAT
  formatVersion: number
  /** App version that produced the archive; the manifest names it (XAR-001 rule 4). */
  appVersion: string
  exportedAt: string
  scope: ManifestScope
  /** Who asked for the export; the restore attributes content to them (rule 8). */
  requestedBy: string
  included: ManifestTypeEntry[]
  excluded: ManifestExcludedType[]
  attachments: ManifestAttachment[]
  /** True when the archive is known to be incomplete; `notes` says why (rule 9). */
  partial: boolean
  notes?: string
}

/**
 * Types an export never contains, with the reason. Secrets are called out
 * explicitly instead of being silently absent (XAR-001 rule 5).
 */
export const EXCLUDED_BY_DESIGN: readonly ManifestExcludedType[] = [
  { type: 'secrets', reason: 'API keys, sync keys and vault values are never exported' },
  {
    type: 'other_member_pages',
    reason: 'pages owned by another workspace member are that member’s data, not the exporter’s',
  },
  {
    type: 'hosted_files',
    reason: 'files the plan no longer stores are listed in the manifest but not included',
  },
  {
    type: 'audit_entries',
    reason: 'audit entries about other members are not included in a personal export',
  },
]

export interface BuildManifestInput {
  appVersion: string
  exportedAt: string
  scope: ManifestScope
  requestedBy: string
  /** Type name → rows, in the order the archive writes them. */
  tables: Record<string, readonly unknown[]>
  attachments?: readonly ManifestAttachment[]
  /** Extra exclusions beyond {@link EXCLUDED_BY_DESIGN}. */
  excluded?: readonly ManifestExcludedType[]
  /** Set when the export is incomplete; `notes` explains what is missing. */
  partial?: boolean
  notes?: string
}

/**
 * Build a manifest from the exact rows an archive will contain. The caller
 * passes the same rows to the archive writer, so the counts and hashes cannot
 * drift from the payload: one input object feeds both.
 */
export function buildExportManifest(input: BuildManifestInput): NotesExportManifest {
  const included: ManifestTypeEntry[] = Object.entries(input.tables).map(([type, rows]) => {
    const fingerprint = contentFingerprint(rows)
    return { type, count: fingerprint.count, hash: fingerprint.hash }
  })
  const manifest: NotesExportManifest = {
    format: NOTES_ARCHIVE_FORMAT,
    formatVersion: NOTES_ARCHIVE_FORMAT_VERSION,
    appVersion: input.appVersion,
    exportedAt: input.exportedAt,
    scope: input.scope,
    requestedBy: input.requestedBy,
    included,
    excluded: [...EXCLUDED_BY_DESIGN, ...(input.excluded ?? [])],
    attachments: [...(input.attachments ?? [])],
    partial: input.partial ?? false,
  }
  if (input.notes) manifest.notes = input.notes
  return manifest
}

type ManifestPath = (string | number)[]

/** One validation problem, shaped like a zod issue so the message keeps its shape. */
export interface ManifestIssue {
  path: ManifestPath
  message: string
}

const isPlainObject = (v: unknown): v is Record<string, unknown> =>
  typeof v === 'object' && v !== null && !Array.isArray(v)

const describe = (v: unknown): string => {
  if (v === null) return 'null'
  if (Array.isArray(v)) return 'array'
  if (typeof v === 'number' && !Number.isFinite(v)) return String(v)
  return typeof v
}

const expected = (kind: string, v: unknown): string =>
  `Invalid input: expected ${kind}, received ${describe(v)}`

const FORMAT_MISMATCH = `Invalid input: expected "${NOTES_ARCHIVE_FORMAT}"`
const SCOPE_KIND_OPTIONS = 'Invalid option: expected one of "workspace"|"note"'

function readString(
  raw: unknown,
  path: ManifestPath,
  issues: ManifestIssue[],
): string | undefined {
  if (typeof raw !== 'string') {
    issues.push({ path, message: expected('string', raw) })
    return undefined
  }
  return raw
}

function readBoolean(
  raw: unknown,
  path: ManifestPath,
  issues: ManifestIssue[],
): boolean | undefined {
  if (typeof raw !== 'boolean') {
    issues.push({ path, message: expected('boolean', raw) })
    return undefined
  }
  return raw
}

interface NumberRules {
  /** Whole number only. */
  int?: boolean
  /** Inclusive lower bound. */
  min?: number
  /** Exclusive lower bound. */
  above?: number
}

function readNumber(
  raw: unknown,
  path: ManifestPath,
  issues: ManifestIssue[],
  rules: NumberRules = {},
): number | undefined {
  if (typeof raw !== 'number' || !Number.isFinite(raw)) {
    issues.push({ path, message: expected('number', raw) })
    return undefined
  }
  if (rules.int && !Number.isInteger(raw)) {
    issues.push({ path, message: 'Invalid input: expected int, received number' })
    return undefined
  }
  if (rules.min !== undefined && raw < rules.min) {
    issues.push({ path, message: `Too small: expected number to be >=${rules.min}` })
    return undefined
  }
  if (rules.above !== undefined && raw <= rules.above) {
    issues.push({ path, message: `Too small: expected number to be >${rules.above}` })
    return undefined
  }
  return raw
}

function readArray(
  raw: unknown,
  path: ManifestPath,
  issues: ManifestIssue[],
): unknown[] | undefined {
  if (!Array.isArray(raw)) {
    issues.push({ path, message: expected('array', raw) })
    return undefined
  }
  return raw
}

/** `scope` of a manifest. Unknown keys are dropped, as the object schema dropped them. */
function readScope(
  raw: unknown,
  path: ManifestPath,
  issues: ManifestIssue[],
): ManifestScope | undefined {
  if (!isPlainObject(raw)) {
    issues.push({ path, message: expected('object', raw) })
    return undefined
  }
  const before = issues.length
  const kind = raw.kind
  const scopeKind: ManifestScope['kind'] | undefined =
    kind === 'workspace' || kind === 'note' ? kind : undefined
  if (!scopeKind) issues.push({ path: [...path, 'kind'], message: SCOPE_KIND_OPTIONS })
  const noteId =
    raw.noteId === undefined
      ? undefined
      : readNumber(raw.noteId, [...path, 'noteId'], issues, { int: true, above: 0 })
  const title =
    raw.title === undefined ? undefined : readString(raw.title, [...path, 'title'], issues)
  if (issues.length !== before || !scopeKind) return undefined
  const scope: ManifestScope = { kind: scopeKind }
  if (noteId !== undefined) scope.noteId = noteId
  if (title !== undefined) scope.title = title
  return scope
}

function readTypeEntry(
  raw: unknown,
  path: ManifestPath,
  issues: ManifestIssue[],
): ManifestTypeEntry | undefined {
  if (!isPlainObject(raw)) {
    issues.push({ path, message: expected('object', raw) })
    return undefined
  }
  const before = issues.length
  const type = readString(raw.type, [...path, 'type'], issues)
  const count = readNumber(raw.count, [...path, 'count'], issues, { int: true, min: 0 })
  const hash = readString(raw.hash, [...path, 'hash'], issues)
  if (issues.length !== before || type === undefined || count === undefined || hash === undefined) {
    return undefined
  }
  return { type, count, hash }
}

function readExcludedType(
  raw: unknown,
  path: ManifestPath,
  issues: ManifestIssue[],
): ManifestExcludedType | undefined {
  if (!isPlainObject(raw)) {
    issues.push({ path, message: expected('object', raw) })
    return undefined
  }
  const before = issues.length
  const type = readString(raw.type, [...path, 'type'], issues)
  const reason = readString(raw.reason, [...path, 'reason'], issues)
  if (issues.length !== before || type === undefined || reason === undefined) return undefined
  return { type, reason }
}

function readAttachment(
  raw: unknown,
  path: ManifestPath,
  issues: ManifestIssue[],
): ManifestAttachment | undefined {
  if (!isPlainObject(raw)) {
    issues.push({ path, message: expected('object', raw) })
    return undefined
  }
  const before = issues.length
  const attachmentPath = readString(raw.path, [...path, 'path'], issues)
  const byteSize = readNumber(raw.byteSize, [...path, 'byteSize'], issues, { int: true, min: 0 })
  const hash = readString(raw.hash, [...path, 'hash'], issues)
  if (
    issues.length !== before ||
    attachmentPath === undefined ||
    byteSize === undefined ||
    hash === undefined
  ) {
    return undefined
  }
  return { path: attachmentPath, byteSize, hash }
}

function readList<T>(
  raw: unknown,
  path: ManifestPath,
  issues: ManifestIssue[],
  readItem: (item: unknown, itemPath: ManifestPath, issues: ManifestIssue[]) => T | undefined,
): T[] | undefined {
  const list = readArray(raw, path, issues)
  if (!list) return undefined
  const before = issues.length
  const out: T[] = []
  list.forEach((item, index) => {
    const value = readItem(item, [...path, index], issues)
    if (value !== undefined) out.push(value)
  })
  return issues.length === before ? out : undefined
}

/**
 * Validate a parsed manifest. Was `manifestSchema`; the object was not
 * `.strict()`, so unknown keys are still dropped rather than rejected.
 */
export function validateExportManifest(
  value: unknown,
): { data: NotesExportManifest } | { issues: ManifestIssue[] } {
  if (!isPlainObject(value)) {
    return { issues: [{ path: [], message: expected('object', value) }] }
  }
  const issues: ManifestIssue[] = []
  const format = value.format === NOTES_ARCHIVE_FORMAT ? NOTES_ARCHIVE_FORMAT : undefined
  if (!format) issues.push({ path: ['format'], message: FORMAT_MISMATCH })
  const formatVersion = readNumber(value.formatVersion, ['formatVersion'], issues, {
    int: true,
    min: 0,
  })
  const appVersion = readString(value.appVersion, ['appVersion'], issues)
  const exportedAt = readString(value.exportedAt, ['exportedAt'], issues)
  const scope = readScope(value.scope, ['scope'], issues)
  const requestedBy = readString(value.requestedBy, ['requestedBy'], issues)
  const included = readList(value.included, ['included'], issues, readTypeEntry)
  const excluded = readList(value.excluded, ['excluded'], issues, readExcludedType)
  const attachments = readList(value.attachments, ['attachments'], issues, readAttachment)
  const partial = readBoolean(value.partial, ['partial'], issues)
  const notes = value.notes === undefined ? undefined : readString(value.notes, ['notes'], issues)
  if (
    issues.length > 0 ||
    !format ||
    formatVersion === undefined ||
    appVersion === undefined ||
    exportedAt === undefined ||
    !scope ||
    requestedBy === undefined ||
    !included ||
    !excluded ||
    !attachments ||
    partial === undefined
  ) {
    return { issues }
  }
  const manifest: NotesExportManifest = {
    format,
    formatVersion,
    appVersion,
    exportedAt,
    scope,
    requestedBy,
    included,
    excluded,
    attachments,
    partial,
  }
  if (notes !== undefined) manifest.notes = notes
  return { data: manifest }
}

export type ManifestCheck =
  | { ok: true; manifest: NotesExportManifest }
  | { ok: false; code: 'invalid' | 'newer-version' | 'wrong-format'; message: string }

/**
 * Validate a parsed manifest and gate on its format version.
 *
 * A newer archive is refused with BOTH versions named (XAR-005 rule 4) rather
 * than half-read: the reader cannot know what a future format means.
 */
export function checkExportManifest(value: unknown): ManifestCheck {
  const parsed = validateExportManifest(value)
  if ('issues' in parsed) {
    return {
      ok: false,
      code: 'invalid',
      message: `manifest is not a ${NOTES_ARCHIVE_FORMAT} document: ${parsed.issues
        .map((issue) => `${issue.path.join('.')}: ${issue.message}`)
        .join('; ')}`,
    }
  }
  const manifest = parsed.data
  if (manifest.formatVersion > NOTES_ARCHIVE_FORMAT_VERSION) {
    return {
      ok: false,
      code: 'newer-version',
      message: `archive format version ${manifest.formatVersion} is newer than this app supports (${NOTES_ARCHIVE_FORMAT_VERSION}); update the app to import it`,
    }
  }
  return { ok: true, manifest }
}

export interface ManifestMismatch {
  type: string
  expected: number | null
  actual: number | null
  expectedHash: string | null
  actualHash: string | null
  kind: 'count' | 'hash' | 'missing' | 'unexpected'
}

/**
 * Compare a manifest with the payload actually found in the archive. A restore
 * runs this BEFORE writing anything (XAR-005 rule 8), so a truncated archive
 * cannot half-fill a workspace.
 */
export function compareManifestToPayload(
  manifest: NotesExportManifest,
  payload: Record<string, readonly unknown[]>,
): ManifestMismatch[] {
  const mismatches: ManifestMismatch[] = []
  const seen = new Set<string>()
  for (const entry of manifest.included) {
    seen.add(entry.type)
    const rows = payload[entry.type]
    if (!rows) {
      mismatches.push({
        type: entry.type,
        expected: entry.count,
        actual: null,
        expectedHash: entry.hash,
        actualHash: null,
        kind: 'missing',
      })
      continue
    }
    const fingerprint = contentFingerprint(rows)
    if (fingerprint.count !== entry.count) {
      mismatches.push({
        type: entry.type,
        expected: entry.count,
        actual: fingerprint.count,
        expectedHash: entry.hash,
        actualHash: fingerprint.hash,
        kind: 'count',
      })
    } else if (fingerprint.hash !== entry.hash) {
      mismatches.push({
        type: entry.type,
        expected: entry.count,
        actual: fingerprint.count,
        expectedHash: entry.hash,
        actualHash: fingerprint.hash,
        kind: 'hash',
      })
    }
  }
  for (const type of Object.keys(payload)) {
    if (seen.has(type)) continue
    const rows = payload[type] ?? []
    mismatches.push({
      type,
      expected: null,
      actual: rows.length,
      expectedHash: null,
      actualHash: contentFingerprint(rows).hash,
      kind: 'unexpected',
    })
  }
  return mismatches
}

/**
 * Short, human-readable id for a manifest. Used in file names and job records
 * so two exports of the same note are distinguishable without opening them.
 */
export function manifestShortId(manifest: NotesExportManifest): string {
  return fnv1a64(
    `${manifest.exportedAt}|${manifest.scope.kind}|${manifest.scope.noteId ?? ''}|${manifest.included
      .map((entry) => `${entry.type}:${entry.count}:${entry.hash}`)
      .join(',')}`,
  ).slice(0, 8)
}
