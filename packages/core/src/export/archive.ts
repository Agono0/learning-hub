/**
 * The notes archive: one zip that holds a manifest, a lossless payload and the
 * readable files, and that can be read back without trusting it.
 *
 * Why a zip and not a JSON blob: XAR-002 rule 1 asks for "a JSON document plus
 * assets in one container", and the container has to carry attachments without
 * base64 bloat. The existing `backupAll` envelope stays the whole-database
 * backup; this archive is the scoped, self-describing, restorable export.
 *
 * Reading is deliberately paranoid. `openBoundedZip` (../archive-limits) is
 * the only zip reader: it enforces size, entry-count and total-size limits
 * before inflating, rejects path escapes and duplicate names, and verifies
 * CRCs. On top of that this module requires the manifest to be the FIRST
 * entry, refuses a newer format version with both versions named, and compares
 * every type's count and content hash before returning anything to a caller
 * that might write to the database (XAR-005 rules 4, 7 and 8).
 */
import { strFromU8, strToU8, zipSync } from 'fflate'
import { openBoundedZip, type ArchiveLimits } from '../archive-limits'
import {
  MANIFEST_ENTRY,
  NOTES_ARCHIVE_FORMAT,
  checkExportManifest,
  compareManifestToPayload,
  type ManifestMismatch,
  type NotesExportManifest,
} from './manifest'
import type { ExportableBullet, ExportableNote } from './markdown'

/** A note link row as an archive carries it. */
export interface ExportableNoteLink {
  id?: number
  fromNoteId: number
  toNoteId: number
  type?: string | null
  context?: string | null
  createdAt?: string | null
}

/**
 * Limits for our own archive. Smaller than APKG's because a notes archive has
 * no reason to hold a 64 MiB single entry, and the reader allocates to the
 * declared size once the caps pass.
 */
export const NOTES_ARCHIVE_LIMITS: ArchiveLimits = {
  maxInputBytes: 100 * 1024 * 1024,
  maxEntryBytes: 32 * 1024 * 1024,
  maxEntries: 20_000,
  maxTotalBytes: 128 * 1024 * 1024,
}

/** Payload file inside the archive that a restore reads. */
export const ARCHIVE_PAYLOAD_ENTRY = 'notes.json'

/** Logical type names in the manifest and in the payload. */
export const ARCHIVE_TYPES = ['notes', 'note_links', 'note_bullets'] as const

export interface NotesArchiveInput {
  manifest: NotesExportManifest
  notes: readonly ExportableNote[]
  links?: readonly ExportableNoteLink[]
  bullets?: readonly ExportableBullet[]
  /** Archive path -> Markdown text. */
  markdownFiles?: ReadonlyMap<string, string>
  /** Pre-rendered notes CSV (BOM included by the caller via notesToCsv). */
  csv?: string
  readme?: string
  /** Archive path (without the attachments/ prefix) -> bytes. */
  attachments?: ReadonlyMap<string, Uint8Array>
}

/**
 * The rows a manifest was built from, in the same shape the archive writes.
 * Export and manifest use this one function so counts and hashes cannot drift
 * from the payload they describe.
 */
export function notesArchivePayload(input: {
  notes: readonly ExportableNote[]
  links?: readonly ExportableNoteLink[]
  bullets?: readonly ExportableBullet[]
}): Record<string, readonly unknown[]> {
  return {
    notes: input.notes.map((note) => ({
      id: note.id,
      title: note.title,
      content: note.content,
      supertag: note.supertag ?? null,
      fields: note.fields ?? null,
      status: note.status ?? null,
      deckId: note.deckId ?? null,
      createdAt: note.createdAt ?? null,
      updatedAt: note.updatedAt ?? null,
    })),
    note_links: (input.links ?? []).map((link) => ({
      fromNoteId: link.fromNoteId,
      toNoteId: link.toNoteId,
      type: link.type ?? 'related',
      context: link.context ?? null,
    })),
    note_bullets: (input.bullets ?? []).map((bullet) => ({
      noteId: bullet.noteId,
      content: bullet.content,
      position: bullet.position,
      cardId: bullet.cardId ?? null,
    })),
  }
}

/**
 * Build the archive bytes.
 *
 * Entry order matters: `manifest.json` is written first so a person can unzip
 * and read it alone, and the reader checks that it really is first rather than
 * trusting the writer.
 */
export function buildNotesArchive(input: NotesArchiveInput): Uint8Array {
  const payload = notesArchivePayload(input)
  const entries: Record<string, Uint8Array> = {}
  entries[MANIFEST_ENTRY] = strToU8(`${JSON.stringify(input.manifest, null, 2)}\n`)
  entries[ARCHIVE_PAYLOAD_ENTRY] = strToU8(
    `${JSON.stringify({ format: NOTES_ARCHIVE_FORMAT, tables: payload }, null, 2)}\n`,
  )
  if (input.readme) entries['README.md'] = strToU8(input.readme)
  if (input.csv) entries['csv/notes.csv'] = strToU8(input.csv)
  for (const [path, text] of input.markdownFiles ?? []) {
    entries[`markdown/${path.replace(/^\/+/, '')}`] = strToU8(text)
  }
  for (const [path, bytes] of input.attachments ?? []) {
    entries[`attachments/${path.replace(/^\/+/, '')}`] = bytes
  }
  return zipSync(entries, { level: 6 })
}

/**
 * Bundle plain files into a zip (readable-format downloads: one .md per page).
 * Same container, no manifest: a readable export is for reading, not restoring.
 */
export function buildFileBundle(files: ReadonlyMap<string, string | Uint8Array>): Uint8Array {
  const entries: Record<string, Uint8Array> = {}
  for (const [path, value] of files) {
    entries[path.replace(/^\/+/, '')] = typeof value === 'string' ? strToU8(value) : value
  }
  return zipSync(entries, { level: 6 })
}

export type NotesArchiveErrorCode =
  | 'not-archive'
  | 'manifest-not-first'
  | 'manifest-invalid'
  | 'newer-version'
  | 'checksum'
  | 'corrupt'

export interface NotesArchiveContents {
  manifest: NotesExportManifest
  notes: ExportableNote[]
  links: ExportableNoteLink[]
  bullets: ExportableBullet[]
  /** Archive path (after `markdown/`) -> Markdown text. */
  markdown: Map<string, string>
  /** `csv/notes.csv` when present. */
  csv: string | null
  readme: string | null
  /** Archive path (after `attachments/`) -> bytes. */
  attachments: Map<string, Uint8Array>
  /** True when the input was an older format that was upgraded on read. */
  upgradedFrom: number | null
}

export type NotesArchiveReadResult =
  | { ok: true; archive: NotesArchiveContents; warnings: string[] }
  | { ok: false; code: NotesArchiveErrorCode; message: string; mismatches?: ManifestMismatch[] }

/** A zip's local file header. A legacy JSON envelope starts with '{' instead. */
function looksLikeZip(bytes: Uint8Array): boolean {
  return (
    bytes.length >= 4 &&
    bytes[0] === 0x50 &&
    bytes[1] === 0x4b &&
    bytes[2] === 0x03 &&
    bytes[3] === 0x04
  )
}

/**
 * Read and verify an archive.
 *
 * Two accepted shapes:
 * - the current zip archive (manifest first, hashes verified);
 * - a legacy whole-database backup envelope (`{ version, exportedAt, tables }`,
 *   the shape `backupAll` writes) whose `tables.notes` are upgraded to the
 *   current payload (XAR-005 rule 5). The upgrade is a field rename only: the
 *   legacy envelope used the same column names, so nothing is invented.
 */
export function readNotesArchive(bytes: Uint8Array): NotesArchiveReadResult {
  if (looksLikeZip(bytes)) return readZipArchive(bytes)
  return readLegacyEnvelope(bytes)
}

function readZipArchive(bytes: Uint8Array): NotesArchiveReadResult {
  let zip
  try {
    zip = openBoundedZip(bytes, NOTES_ARCHIVE_LIMITS)
  } catch (error) {
    return {
      ok: false,
      code: 'not-archive',
      message: `not a readable zip archive: ${error instanceof Error ? error.message : String(error)}`,
    }
  }
  if (zip.names.length === 0 || zip.names[0] !== MANIFEST_ENTRY) {
    return {
      ok: false,
      code: 'manifest-not-first',
      message: `the first entry must be ${MANIFEST_ENTRY}; this archive starts with ${zip.names[0] ?? 'nothing'}`,
    }
  }
  let manifestRaw: unknown
  try {
    manifestRaw = JSON.parse(strFromU8(zip.read(MANIFEST_ENTRY)))
  } catch (error) {
    return {
      ok: false,
      code: 'manifest-invalid',
      message: `${MANIFEST_ENTRY} is not valid JSON: ${error instanceof Error ? error.message : String(error)}`,
    }
  }
  const checked = checkExportManifest(manifestRaw)
  if (!checked.ok) {
    return {
      ok: false,
      code: checked.code === 'newer-version' ? 'newer-version' : 'manifest-invalid',
      message: checked.message,
    }
  }
  const manifest = checked.manifest

  if (!zip.has(ARCHIVE_PAYLOAD_ENTRY)) {
    return {
      ok: false,
      code: 'checksum',
      message: `archive is missing ${ARCHIVE_PAYLOAD_ENTRY}; it cannot be restored`,
    }
  }
  let payload: Record<string, readonly unknown[]>
  try {
    const parsed = JSON.parse(strFromU8(zip.read(ARCHIVE_PAYLOAD_ENTRY))) as {
      tables?: Record<string, readonly unknown[]>
    }
    payload = parsed.tables ?? {}
  } catch (error) {
    return {
      ok: false,
      code: 'corrupt',
      message: `${ARCHIVE_PAYLOAD_ENTRY} is not valid JSON: ${error instanceof Error ? error.message : String(error)}`,
    }
  }

  const mismatches = compareManifestToPayload(manifest, payload)
  if (mismatches.length > 0) {
    return {
      ok: false,
      code: 'checksum',
      message: `archive does not match its manifest (${mismatches
        .map((m) => `${m.type}:${m.kind}`)
        .join(', ')}); nothing was imported`,
      mismatches,
    }
  }

  const warnings: string[] = []
  if (manifest.partial) {
    warnings.push(
      `this export is marked incomplete${manifest.notes ? `: ${manifest.notes}` : ''} — some data is not in it`,
    )
  }

  const markdown = new Map<string, string>()
  const attachments = new Map<string, Uint8Array>()
  let csv: string | null = null
  let readme: string | null = null
  for (const name of zip.names) {
    if (name === MANIFEST_ENTRY || name === ARCHIVE_PAYLOAD_ENTRY || name.endsWith('/')) continue
    try {
      if (name.startsWith('markdown/')) {
        markdown.set(name.slice('markdown/'.length), strFromU8(zip.read(name)))
      } else if (name.startsWith('attachments/')) {
        attachments.set(name.slice('attachments/'.length), zip.read(name))
      } else if (name === 'csv/notes.csv') {
        csv = strFromU8(zip.read(name))
      } else if (name === 'README.md') {
        readme = strFromU8(zip.read(name))
      }
    } catch (error) {
      return {
        ok: false,
        code: 'corrupt',
        message: `entry ${name} failed its integrity check: ${error instanceof Error ? error.message : String(error)}`,
      }
    }
  }

  return {
    ok: true,
    archive: {
      manifest,
      notes: toNotes(payload['notes'] ?? []),
      links: toLinks(payload['note_links'] ?? []),
      bullets: toBullets(payload['note_bullets'] ?? []),
      markdown,
      csv,
      readme,
      attachments,
      upgradedFrom: null,
    },
    warnings,
  }
}

/**
 * Read a legacy backup envelope. The shape is `{ version, exportedAt, tables }`
 * from `packages/db/src/backup.ts`; only the three note tables are used, and a
 * missing table is an empty list rather than an error, because an older backup
 * may predate links or bullets.
 */
function readLegacyEnvelope(bytes: Uint8Array): NotesArchiveReadResult {
  let parsed: unknown
  try {
    parsed = JSON.parse(new TextDecoder('utf-8', { fatal: true }).decode(bytes))
  } catch {
    return {
      ok: false,
      code: 'not-archive',
      message: 'not a Learning HUB archive: the file is neither a zip archive nor JSON',
    }
  }
  const envelope = parsed as { version?: unknown; exportedAt?: unknown; tables?: unknown }
  if (!envelope || typeof envelope !== 'object' || typeof envelope.tables !== 'object') {
    return {
      ok: false,
      code: 'manifest-invalid',
      message: 'JSON input is not a backup envelope: it has no `tables` object',
    }
  }
  const tables = envelope.tables as Record<string, readonly unknown[]>
  const notes = toNotes(tables['notes'] ?? [])
  const links = toLinks(tables['note_links'] ?? [])
  const bullets = toBullets(tables['note_bullets'] ?? [])
  const payload = notesArchivePayload({ notes, links, bullets })
  const manifest: NotesExportManifest = {
    format: NOTES_ARCHIVE_FORMAT,
    formatVersion: 0,
    appVersion: 'unknown (legacy backup)',
    exportedAt:
      typeof envelope.exportedAt === 'string' ? envelope.exportedAt : new Date(0).toISOString(),
    scope: { kind: 'workspace' },
    requestedBy: 'unknown (legacy backup)',
    included: Object.entries(payload).map(([type, rows]) => ({
      type,
      count: rows.length,
      hash: '',
    })),
    excluded: [],
    attachments: [],
    partial: true,
    notes: 'legacy backup envelope: no manifest, no attachment list',
  }
  return {
    ok: true,
    archive: {
      manifest,
      notes,
      links,
      bullets,
      markdown: new Map(),
      csv: null,
      readme: null,
      attachments: new Map(),
      upgradedFrom: 0,
    },
    warnings: [
      `read a legacy backup (format version ${String(envelope.version ?? 1)}); it has no manifest and no attachments`,
    ],
  }
}

/** Row readers keep unknown input from crashing a restore; a bad row is dropped loudly by the caller's report. */
function toNotes(rows: readonly unknown[]): ExportableNote[] {
  const out: ExportableNote[] = []
  for (const row of rows) {
    const r = row as Record<string, unknown>
    if (typeof r['title'] !== 'string') continue
    out.push({
      id: typeof r['id'] === 'number' ? r['id'] : 0,
      title: r['title'],
      content: typeof r['content'] === 'string' ? r['content'] : '',
      supertag: typeof r['supertag'] === 'string' ? r['supertag'] : null,
      fields:
        r['fields'] && typeof r['fields'] === 'object'
          ? (r['fields'] as Record<string, string>)
          : null,
      status: typeof r['status'] === 'string' ? r['status'] : null,
      deckId: typeof r['deckId'] === 'number' ? r['deckId'] : null,
      createdAt: typeof r['createdAt'] === 'string' ? r['createdAt'] : null,
      updatedAt: typeof r['updatedAt'] === 'string' ? r['updatedAt'] : null,
    })
  }
  return out
}

function toLinks(rows: readonly unknown[]): ExportableNoteLink[] {
  const out: ExportableNoteLink[] = []
  for (const row of rows) {
    const r = row as Record<string, unknown>
    const from = Number(r['fromNoteId'] ?? r['from_note_id'])
    const to = Number(r['toNoteId'] ?? r['to_note_id'])
    if (!Number.isFinite(from) || !Number.isFinite(to)) continue
    out.push({
      fromNoteId: from,
      toNoteId: to,
      type: typeof r['type'] === 'string' ? r['type'] : null,
      context: typeof r['context'] === 'string' ? r['context'] : null,
    })
  }
  return out
}

function toBullets(rows: readonly unknown[]): ExportableBullet[] {
  const out: ExportableBullet[] = []
  for (const row of rows) {
    const r = row as Record<string, unknown>
    const noteId = Number(r['noteId'] ?? r['note_id'])
    if (!Number.isFinite(noteId) || typeof r['content'] !== 'string') continue
    out.push({
      noteId,
      content: r['content'],
      position: Number(r['position'] ?? 0),
      cardId: r['cardId'] == null ? null : Number(r['cardId'] ?? r['card_id']),
    })
  }
  return out
}
