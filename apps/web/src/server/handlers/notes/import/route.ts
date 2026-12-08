/**
 * /api/notes/import — dry run an import (POST) and list past jobs (GET).
 *
 * POST parses the whole input, writes NO note, and stores a job carrying the
 * report and the parsed pages (IPT-001 rules 1 and 5). The response is what the
 * import wizard shows: counts, totals, every unrepresentable item with its
 * location, and the job id the confirm step must reference.
 *
 * Sources in this slice: a Markdown/Obsidian folder, a CSV, and our own
 * archive. A competitor export is not claimed until a fixture proves it
 * (IPT-002 rule 7), so it is refused with the supported list rather than
 * guessed at.
 */
import { z } from 'zod'
import { createImportJob, listImportJobs } from '@learning-hub/db/repos/notes-import'
import {
  applyCsvMapping,
  buildDryRunReport,
  decodeUtf8,
  fingerprintMarkdownFiles,
  fingerprintText,
  importMarkdownFolder,
  inferCsvMapping,
  issue,
  looksLikeNotesCsv,
  parseCsv,
  readNotesCsv,
  sourceKeyForRow,
  type CsvMapping,
  type DryRunReport,
  type ImportableNoteShape,
} from '@learning-hub/core/import'
import {
  bytesFingerprint,
  notePropertiesForExport,
  readNotesArchive,
} from '@learning-hub/core/export'
import { ApiError, readJson, withRoute } from '@/lib/api'
import { requirePrincipal } from '@/lib/auth'
import { decodeBase64 } from './base64'

export const access = {
  public: false,
  scope: 'actor',
  capabilities: ['content.create', 'content.read'],
} as const

/** 32 MiB: a vault or a spreadsheet far beyond this is a wrong folder, not an import. */
const MAX_IMPORT_BODY_BYTES = 32 * 1024 * 1024

const fileSchema = z.object({
  path: z.string().min(1).max(1024),
  bytesBase64: z.string().max(24_000_000),
})

const mappingSchema = z.object({
  columns: z
    .array(
      z.object({
        column: z.string().min(1).max(200),
        target: z.string().min(1).max(200),
        type: z.enum(['text', 'number', 'boolean', 'date']),
      }),
    )
    .min(1)
    .max(500),
  keepUnknown: z.boolean().optional().default(true),
})

const dryRunSchema = z.object({
  source: z.enum(['markdown', 'obsidian', 'csv', 'archive']),
  fileName: z.string().max(300).optional(),
  files: z.array(fileSchema).max(5000).optional(),
  csvBase64: z.string().max(24_000_000).optional(),
  archiveBase64: z.string().max(24_000_000).optional(),
  mapping: mappingSchema.optional(),
})

type DryRunBody = z.infer<typeof dryRunSchema>

/** Notes a parsed input would create, in the shape the job stores and confirm reads. */
type ImportableNote = ImportableNoteShape

function decodeOrThrow(base64: string, label: string): Uint8Array {
  const bytes = decodeBase64(base64)
  if (!bytes) throw new ApiError(400, `${label} is not valid base64`)
  return bytes
}

/** Parse a Markdown/Obsidian folder into notes plus the dry-run report. */
function planMarkdown(body: DryRunBody): {
  notes: ImportableNote[]
  report: DryRunReport
  fingerprint: string
  mapping: null
} {
  if (!body.files || body.files.length === 0) {
    throw new ApiError(400, 'a Markdown import needs at least one file')
  }
  const files = body.files.map((file) => ({
    path: file.path,
    bytes: decodeOrThrow(file.bytesBase64, `file "${file.path}"`),
  }))
  const result = importMarkdownFolder(files)
  const report = buildDryRunReport({
    source: body.source,
    fingerprint: fingerprintMarkdownFiles(files),
    createdAt: new Date().toISOString(),
    pages: result.pages,
    attachments: result.attachments,
    issues: [
      ...result.issues,
      ...result.skipped.map((item) => ({
        severity: 'warning' as const,
        code: 'encoding',
        location: item.path,
        message: item.reason,
      })),
    ],
    skippedFiles: result.skipped.length,
    totals: {
      files: files.length,
      inputBytes: result.totalBytes,
      attachmentBytes: result.attachmentBytes,
    },
  })
  const notes = result.pages.map((page) => ({
    sourceKey: page.sourcePath,
    title: page.title,
    content: page.content,
    properties: page.properties,
    folderPath: page.folderPath,
    // Only a page our own export wrote carries these; a page from the user's
    // vault leaves them undefined and keeps every frontmatter key as a property.
    status: page.metadata?.status,
    supertag: page.metadata?.supertag,
    createdAt: page.metadata?.createdAt,
    updatedAt: page.metadata?.updatedAt,
  }))
  return { notes, report, fingerprint: report.fingerprint, mapping: null }
}

/**
 * Parse a CSV into notes (one note per row) plus the dry-run report.
 *
 * Two shapes arrive here. Our own notes export is read back into the note it
 * describes (folder, status, supertag, timestamps and the `property:` columns),
 * so exporting and re-importing is a round trip. Any other spreadsheet goes
 * through the visible column mapping, where the user confirms what each column
 * becomes.
 */
function planCsv(body: DryRunBody): {
  notes: ImportableNote[]
  report: DryRunReport
  fingerprint: string
  mapping: CsvMapping | null
} {
  if (!body.csvBase64) throw new ApiError(400, 'a CSV import needs the file bytes')
  const bytes = decodeOrThrow(body.csvBase64, 'the CSV file')
  const decoded = decodeUtf8(bytes)
  if (!decoded.ok) {
    throw new ApiError(400, `the CSV file is ${decoded.reason ?? 'not valid UTF-8'}`)
  }
  const parsed = parseCsv(decoded.text)
  if (parsed.header.length === 0) {
    throw new ApiError(400, 'the CSV file has no header row; a header is required')
  }
  const fileName = body.fileName ?? 'csv'
  const fingerprint = fingerprintText(decoded.text)
  const createdAt = new Date().toISOString()

  // A file this app wrote comes back as the notes it described, not as a table
  // of columns to map. An explicit mapping still wins: the user asked for it.
  if (!body.mapping && looksLikeNotesCsv(parsed.header)) {
    const read = readNotesCsv(parsed.header, parsed.rows, parsed.rowNumbers)
    const notes = read.records.map((record) => ({
      sourceKey: sourceKeyForRow(fileName, record.sourceId, record.sourceRow),
      title: record.title,
      content: record.content,
      properties: record.properties,
      folderPath: record.folderPath,
      status: record.status,
      supertag: record.supertag,
      createdAt: record.createdAt,
      updatedAt: record.updatedAt,
    }))
    const propertyKeys = new Set<string>()
    for (const note of notes) {
      for (const key of Object.keys(note.properties ?? {})) propertyKeys.add(key)
    }
    const report = buildDryRunReport({
      source: 'csv',
      fingerprint,
      createdAt,
      pages: [],
      issues: [
        ...parsed.issues,
        ...read.issues,
        issue(
          'info',
          'notes-csv',
          '',
          `read as a Learning HUB notes export: ${notes.length} note(s), ${propertyKeys.size} propert${propertyKeys.size === 1 ? 'y' : 'ies'}; folder, status, supertag and timestamps are kept`,
        ),
      ],
      skippedFiles: 0,
      csvRows: notes.length,
      csvSkippedRows: Math.max(0, parsed.rows.length - notes.length),
      totals: { files: 1, inputBytes: bytes.byteLength, attachmentBytes: 0 },
    })
    return { notes, report, fingerprint: report.fingerprint, mapping: null }
  }

  const mapping: CsvMapping = body.mapping
    ? { columns: body.mapping.columns, keepUnknown: body.mapping.keepUnknown ?? true }
    : inferCsvMapping(parsed.header, parsed.rows.slice(0, 20))
  const applied = applyCsvMapping(mapping, parsed.header, parsed.rows, parsed.rowNumbers)
  const notes = applied.records.map((record) => {
    const properties: Record<string, string> = { ...record.values }
    // A column mapped to "content" is the note body, not a property.
    const content = properties['content'] ?? ''
    delete properties['content']
    return {
      sourceKey: sourceKeyForRow(fileName, properties['id'] ?? '', record.sourceRow),
      title: record.title,
      content,
      properties,
      folderPath: '',
    }
  })
  const report = buildDryRunReport({
    source: 'csv',
    fingerprint,
    createdAt,
    pages: [],
    issues: [...parsed.issues, ...applied.issues],
    skippedFiles: 0,
    csvRows: notes.length,
    csvSkippedRows: Math.max(0, parsed.rows.length - notes.length),
    totals: { files: 1, inputBytes: bytes.byteLength, attachmentBytes: 0 },
  })
  return { notes, report, fingerprint: report.fingerprint, mapping }
}

/** Read our own archive (or a legacy backup envelope) into notes plus the report. */
function planArchive(body: DryRunBody): {
  notes: ImportableNote[]
  report: DryRunReport
  fingerprint: string
  mapping: null
} {
  if (!body.archiveBase64) throw new ApiError(400, 'an archive import needs the file bytes')
  const bytes = decodeOrThrow(body.archiveBase64, 'the archive')
  const read = readNotesArchive(bytes)
  if (!read.ok) throw new ApiError(400, read.message, { code: read.code })
  // The payload carries the note's own values (status, supertag, both
  // timestamps), so a restore writes them back instead of dropping them and
  // leaving every note at the default status with the import time. The import's
  // bookkeeping keys are not page properties; the folder is carried separately.
  const notes = read.archive.notes.map((note) => ({
    sourceKey: `archive:${note.title.toLowerCase()}`,
    title: note.title,
    content: note.content,
    properties: notePropertiesForExport({ fields: note.fields ?? null }),
    folderPath: note.fields?.['source_folder'] ?? '',
    status: note.status ?? undefined,
    supertag: note.supertag ?? undefined,
    createdAt: note.createdAt ?? undefined,
    updatedAt: note.updatedAt ?? undefined,
  }))
  const report = buildDryRunReport({
    source: 'archive',
    fingerprint: bytesFingerprint(bytes),
    createdAt: new Date().toISOString(),
    pages: [],
    attachments: [...read.archive.attachments.keys()].map((path) => ({
      sourcePath: path,
      byteSize: read.archive.attachments.get(path)?.byteLength ?? 0,
      referenced: false,
    })),
    issues: [],
    skippedFiles: 0,
    warnings: read.warnings,
    totals: {
      files: 1,
      inputBytes: bytes.byteLength,
      attachmentBytes: [...read.archive.attachments.values()].reduce(
        (sum, item) => sum + item.byteLength,
        0,
      ),
    },
  })
  return { notes, report, fingerprint: report.fingerprint, mapping: null }
}

export const POST = withRoute(async (req: Request) => {
  const principal = requirePrincipal(req, { capability: 'content.create' })
  const body = await readJson(req, dryRunSchema, { maxBytes: MAX_IMPORT_BODY_BYTES })
  const planned =
    body.source === 'csv'
      ? planCsv(body)
      : body.source === 'archive'
        ? planArchive(body)
        : planMarkdown(body)

  const job = createImportJob({
    // Who asked for the dry run, so the read and the rollback can tell whose job it is (#7089).
    requestedBy: principal.actorId,
    source: body.source,
    fingerprint: planned.fingerprint,
    fileName: body.fileName ?? null,
    report: planned.report as unknown as Record<string, unknown>,
    mapping: (planned.mapping ?? null) as unknown as Record<string, unknown> | null,
    payload: { notes: planned.notes },
    counts: planned.report.counts as unknown as Record<string, number>,
  })

  return Response.json({
    ok: true,
    job: {
      id: job.id,
      source: job.source,
      status: job.status,
      fingerprint: job.fingerprint,
      fileName: job.fileName,
      createdAt: job.createdAt,
      counts: job.counts,
    },
    report: planned.report,
  })
})

export const GET = withRoute(async (req: Request) => {
  requirePrincipal(req, { capability: 'content.read' })
  const jobs = listImportJobs(20).map((job) => ({
    id: job.id,
    source: job.source,
    status: job.status,
    fileName: job.fileName,
    counts: job.counts,
    createdAt: job.createdAt,
    completedAt: job.completedAt,
    rolledBackAt: job.rolledBackAt,
  }))
  return Response.json({ jobs })
})
