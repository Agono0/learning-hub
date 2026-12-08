/**
 * /api/notes/export — download notes as an archive, Markdown files or CSV.
 *
 * GET ?format=archive|markdown|csv[&noteId=<id>]
 *
 * - archive: the restorable zip (manifest first, lossless payload, readable
 *   files). This is the one to offer first, because it is the one a restore can
 *   use (XAR-002 rule 8).
 * - markdown: a zip of one `.md` per note, for reading and for other tools.
 * - csv: one table, UTF-8 with a byte-order mark.
 *
 * An unknown format is refused with the supported list (rule 10), never
 * silently replaced by another. PDF is not supported yet: it needs a renderer
 * and a stated "this is a rendering, not a data format" note, so it is left out
 * rather than shipped as a fake.
 *
 * The file name is built by `buildExportFileName`, the same function every
 * export surface uses, so an Arabic title stays Arabic in the download
 * (XAR-004) instead of collapsing to "deck".
 */
import { z } from 'zod'
import { collectNotesForExport } from '@learning-hub/db/repos/notes-import'
import {
  buildExportFileName,
  buildExportManifest,
  buildFileBundle,
  buildNotesArchive,
  buildNotesReadme,
  contentDisposition,
  noteMarkdownPath,
  notesArchivePayload,
  notesToCsv,
  noteToMarkdown,
} from '@learning-hub/core/export'
import { ApiError, withRoute } from '@/lib/api'
import { requirePrincipal } from '@/lib/auth'
import { writeScope } from '@/server/write-scope'

export const access = { public: false, scope: 'actor', capability: 'content.read' } as const

/** Named in every archive's manifest; bump with the release. */
/**
 * Copies a `Uint8Array` into a fresh `ArrayBuffer`-backed view. `fflate` returns
 * `Uint8Array<ArrayBufferLike>`, which TypeScript's DOM lib does not accept as a
 * `BodyInit` because the backing buffer might be shared; the copy owns a plain
 * `ArrayBuffer`, which satisfies the type and makes the ownership guarantee real.
 */
function copyAsBodyInit(bytes: Uint8Array): Uint8Array<ArrayBuffer> {
  return new Uint8Array(bytes)
}

const APP_VERSION = '0.1.0'

/** Formats this route serves. PDF is deliberately absent (see the header). */
export const SUPPORTED_EXPORT_FORMATS = ['archive', 'markdown', 'csv'] as const

const querySchema = z.object({
  format: z.string().default('archive'),
  noteId: z.coerce.number().int().positive().optional(),
})

export const GET = withRoute(async (req: Request) => {
  const principal = requirePrincipal(req, { capability: 'content.read' })
  const params = Object.fromEntries(new URL(req.url).searchParams)
  const parsed = querySchema.safeParse(params)
  if (!parsed.success) {
    throw new ApiError(
      400,
      'invalid query',
      parsed.error.issues.map((issue) => ({
        path: issue.path.map(String).join('.'),
        message: issue.message,
      })),
    )
  }
  const format = parsed.data.format
  if (!(SUPPORTED_EXPORT_FORMATS as readonly string[]).includes(format)) {
    throw new ApiError(400, `unsupported export format "${format}"`, {
      supported: SUPPORTED_EXPORT_FORMATS,
    })
  }

  const bundle = collectNotesForExport({
    ...(parsed.data.noteId === undefined ? {} : { noteId: parsed.data.noteId }),
    scope: writeScope(principal),
  })
  if (parsed.data.noteId !== undefined && bundle.notes.length === 0) {
    throw new ApiError(404, 'note not found')
  }

  const exportedAt = new Date().toISOString()
  const notes = bundle.notes.map((note) => ({
    id: note.id,
    title: note.title,
    content: note.content,
    supertag: note.supertag,
    fields: note.fields,
    status: note.status,
    deckId: note.deckId,
    createdAt: note.createdAt,
    updatedAt: note.updatedAt,
  }))
  const bullets = bundle.bullets.map((bullet) => ({
    noteId: bullet.noteId,
    content: bullet.content,
    position: bullet.position,
    cardId: bullet.cardId,
  }))
  const links = bundle.links.map((link) => ({
    fromNoteId: link.fromNoteId,
    toNoteId: link.toNoteId,
    type: link.type,
    context: link.context,
  }))
  const scope =
    parsed.data.noteId === undefined
      ? ({ kind: 'workspace' } as const)
      : ({
          kind: 'note',
          noteId: parsed.data.noteId,
          title: notes[0]?.title ?? '',
        } as const)

  const fileName = buildExportFileName({
    kind: parsed.data.noteId === undefined ? 'workspace' : 'note',
    title: parsed.data.noteId === undefined ? null : (notes[0]?.title ?? null),
    at: exportedAt,
    extension: format === 'csv' ? 'csv' : 'zip',
  })

  if (format === 'csv') {
    return new Response(notesToCsv(notes), {
      headers: {
        'content-type': 'text/csv; charset=utf-8',
        'content-disposition': contentDisposition(fileName.name),
        'cache-control': 'no-store',
      },
    })
  }

  // Both remaining formats are zips; only the archive carries the manifest and
  // the lossless payload.
  const markdownFiles = new Map<string, string>()
  const taken: string[] = []
  for (const note of notes) {
    const path = noteMarkdownPath(note, taken)
    taken.push(path)
    markdownFiles.set(path, noteToMarkdown(note, { exportedAt, appVersion: APP_VERSION, bullets }))
  }

  if (format === 'markdown') {
    const readme = buildNotesReadme({
      appVersion: APP_VERSION,
      exportedAt,
      scope: scope.kind,
      noteTitle: scope.kind === 'note' ? scope.title : undefined,
      counts: {
        notes: notes.length,
        markdownFiles: markdownFiles.size,
        csvRows: 0,
        attachments: 0,
      },
    })
    const files = new Map<string, string>(markdownFiles)
    files.set('README.md', readme)
    const bytes = buildFileBundle(files)
    return new Response(copyAsBodyInit(bytes), {
      headers: {
        'content-type': 'application/zip',
        'content-disposition': contentDisposition(fileName.name),
        'cache-control': 'no-store',
      },
    })
  }

  const tables = notesArchivePayload({ notes, links, bullets })
  const manifest = buildExportManifest({
    appVersion: APP_VERSION,
    exportedAt,
    scope,
    requestedBy: 'local',
    tables,
  })
  const csv = notesToCsv(notes)
  const readme = buildNotesReadme({
    appVersion: APP_VERSION,
    exportedAt,
    scope: scope.kind,
    noteTitle: scope.kind === 'note' ? scope.title : undefined,
    counts: {
      notes: notes.length,
      markdownFiles: markdownFiles.size,
      csvRows: notes.length,
      attachments: 0,
    },
  })
  const bytes = buildNotesArchive({
    manifest,
    notes,
    links,
    bullets,
    markdownFiles,
    csv,
    readme,
  })
  return new Response(copyAsBodyInit(bytes), {
    headers: {
      'content-type': 'application/zip',
      'content-disposition': contentDisposition(fileName.name),
      'cache-control': 'no-store',
    },
  })
})
