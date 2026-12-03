/**
 * Markdown export of notes: one file per note, frontmatter plus the body.
 *
 * The notes table stores its body AS Markdown (`notes.content`), so writing a
 * note to a `.md` file loses nothing in the body itself. What a readable
 * Markdown file cannot carry is the relational part: which bullet became which
 * card, and the WHY-context on each backlink. Those go into frontmatter so
 * they survive a human reading the file, and {@link describeMarkdownLosses}
 * states exactly what a reader gives up (XAR-002 rule 4).
 *
 * This module deliberately does NOT parse Markdown into blocks. The block
 * model and its Markdown mapping live in bundle 1a
 * (`packages/core/src/blocks/markdown.ts`); a second parser here would drift
 * from it, so export writes the stored body verbatim and import keeps the
 * file body verbatim.
 */
import { stringify as stringifyYaml } from 'yaml'
import { MAX_FILE_NAME_CHARS, sanitizeFileName, truncateCodePoints } from './filename'

/** The subset of a note row an export needs. */
export interface ExportableNote {
  id: number
  title: string
  content: string
  supertag?: string | null
  fields?: Record<string, string> | null
  status?: string | null
  deckId?: number | null
  createdAt?: string | null
  updatedAt?: string | null
}

/** One bullet that became a flashcard, as it appears in frontmatter. */
export interface ExportableBullet {
  noteId: number
  content: string
  position: number
  cardId?: number | null
}

export interface NoteMarkdownOptions {
  /** ISO time the export ran; written into frontmatter so a file says when it is from. */
  exportedAt: string
  /** App version that produced the file. */
  appVersion: string
  /** Bullets that became cards; only the ones with a card id are recorded. */
  bullets?: readonly ExportableBullet[]
}

/**
 * Reserved frontmatter keys this exporter writes. An imported note keeps them
 * as page properties, so a later export does not duplicate them.
 */
export const EXPORT_FRONTMATTER_KEYS = [
  'title',
  'learninghub_id',
  'status',
  'supertag',
  'deck_id',
  'created',
  'updated',
  'exported_at',
  'app_version',
  'linked_cards',
] as const

/**
 * Note fields that record how a note got here, not what the learner wrote.
 *
 * `source_path`, `source_kind`, `import_job_id` and friends exist so a repeat
 * import can recognise the page it made and a rollback can find it again. They
 * are our bookkeeping, so they stay out of every readable export: a CSV or a
 * Markdown file belongs to the learner, and a job id in it is noise that a
 * re-import would then copy back as a page property.
 */
export const INTERNAL_NOTE_FIELDS = [
  'source_path',
  'source_folder',
  'source_kind',
  'import_job_id',
  'import_copy',
] as const

/**
 * The learner's own properties, with the import bookkeeping removed.
 *
 * The folder is not lost by dropping `source_folder`: both readable formats
 * carry it in their own column (`folder` in the CSV, the directory in the
 * Markdown archive), and the importer writes it back to the field.
 */
export function notePropertiesForExport(
  note: Pick<ExportableNote, 'fields'>,
): Record<string, string> {
  const out: Record<string, string> = {}
  for (const [key, value] of Object.entries(note.fields ?? {})) {
    if ((INTERNAL_NOTE_FIELDS as readonly string[]).includes(key)) continue
    out[key] = value
  }
  return out
}

/**
 * Render one note as a Markdown file.
 *
 * Layout:
 * ```
 * ---
 * title: ...
 * learninghub_id: 12
 * ...
 * ---
 * <body verbatim>
 * ```
 * The body is written exactly as stored (no re-wrapping, no escaping) so a
 * round trip through export -> import keeps the bytes the user typed.
 */
export function noteToMarkdown(note: ExportableNote, opts: NoteMarkdownOptions): string {
  const front: Record<string, unknown> = {
    title: note.title,
    learninghub_id: note.id,
    exported_at: opts.exportedAt,
    app_version: opts.appVersion,
  }
  if (note.status) front.status = note.status
  if (note.supertag) front.supertag = note.supertag
  if (note.deckId != null) front.deck_id = note.deckId
  if (note.createdAt) front.created = note.createdAt
  if (note.updatedAt) front.updated = note.updatedAt

  // Typed-note fields (Tana-style supertag values) are page properties. They
  // are flat strings by schema, so they map onto YAML scalars one to one.
  for (const [key, value] of Object.entries(notePropertiesForExport(note))) {
    if (front[key] === undefined) front[key] = value
  }

  const linked = (opts.bullets ?? [])
    .filter((bullet) => bullet.noteId === note.id && bullet.cardId != null)
    .map((bullet) => ({ card_id: bullet.cardId, text: bullet.content }))
  if (linked.length > 0) front.linked_cards = linked

  const yaml = stringifyYaml(front, { lineWidth: 0 }).trimEnd()
  const body = note.content.replace(/\r\n/g, '\n')
  // No newline is appended to the body: the file ends exactly where the note
  // ends, so import gives the stored text back byte for byte. A trailing
  // newline added here came back as part of the body on every round trip.
  return `---\n${yaml}\n---\n\n${body}`
}

/**
 * Path inside the archive for one note's Markdown file.
 *
 * Notes have no page tree yet (bundle 2 owns that). When a note was imported
 * with a folder path we keep it in `fields.source_folder`, so an export of an
 * Obsidian vault mirrors the folders the user came from instead of flattening
 * everything into one directory.
 */
export function noteMarkdownPath(note: ExportableNote, taken: Iterable<string> = []): string {
  const folder = (note.fields?.source_folder ?? '')
    .split('/')
    .map((part) => sanitizeFileName(part).name)
    .filter((part) => part !== '' && part !== 'export')
    .join('/')
  const used = new Set<string>()
  for (const t of taken) used.add(t.toLowerCase())
  const fallback = `note-${note.id}`
  const stem = sanitizeFileName(note.title, { fallbackBase: fallback }).name
  const first = sanitizeFileName(note.title, { fallbackBase: fallback, extension: 'md' }).name
  let fileName = first
  let n = 2
  const pathOf = (name: string) => (folder ? `${folder}/${name}` : name).toLowerCase()
  while (used.has(pathOf(fileName))) {
    // The suffix is reserved inside the cap and appended after the stem is truncated. Building
    // the candidate as `title (n)` and sanitizing it instead let the truncation cut the suffix
    // off, so every candidate came back equal to the first and the loop never ended.
    fileName = `${stemForSuffix(stem, fallback, n)}.md`
    n += 1
    if (n > 999) {
      // A thousand notes with one title is not a real archive; a clock keeps this total.
      fileName = `${stemForSuffix(stem, fallback, Date.now())}.md`
      break
    }
  }
  return folder ? `${folder}/${fileName}` : fileName
}

/** The stem, cut so that the suffix and the extension still fit inside the cap. */
function stemForSuffix(stem: string, fallback: string, n: number): string {
  const suffix = ` (${n})`
  const budget = Math.max(1, MAX_FILE_NAME_CHARS - '.md'.length - [...suffix].length)
  const cut = truncateCodePoints(stem, budget).trim()
  return `${cut || fallback}${suffix}`
}

/**
 * What a readable Markdown export cannot carry, in plain language. The export
 * README prints this list verbatim (XAR-002 rule 4: the fallback is stated in
 * the README, not discovered by the user later).
 */
export function describeMarkdownLosses(): string[] {
  return [
    'Bullets that became flashcards keep their text; the card itself (scheduling history, review log) is not in the Markdown file.',
    'A backlink records its relation type and its WHY-context; Markdown keeps the link target only.',
    'Attachments are listed by name; the files themselves are in the archive’s attachments folder, not inside the .md file.',
    'Page history, comments and anything that is not page content are not part of a Markdown export.',
  ]
}

/** The export README: what the archive holds, how to read it, what it loses. */
export function buildNotesReadme(input: {
  appVersion: string
  exportedAt: string
  scope: 'workspace' | 'note'
  noteTitle?: string
  counts: { notes: number; markdownFiles: number; csvRows: number; attachments: number }
}): string {
  const lines: string[] = []
  lines.push('# Learning HUB notes export')
  lines.push('')
  lines.push(
    input.scope === 'note'
      ? `One note${input.noteTitle ? `: “${input.noteTitle}”` : ''}.`
      : 'Every note in this workspace.',
  )
  lines.push('')
  lines.push(`- Exported: ${input.exportedAt}`)
  lines.push(`- App version: ${input.appVersion}`)
  lines.push(`- Notes: ${input.counts.notes}`)
  lines.push(`- Markdown files: ${input.counts.markdownFiles}`)
  lines.push(`- CSV rows: ${input.counts.csvRows}`)
  lines.push(`- Attachments: ${input.counts.attachments}`)
  lines.push('')
  lines.push('## What is in here')
  lines.push('')
  lines.push(
    '- `manifest.json` — first entry: every included type with a row count and a content hash, and every excluded type with a reason.',
  )
  lines.push(
    '- `notes.json` — the lossless payload this app restores from (notes, links and bullets).',
  )
  lines.push('- `markdown/` — one `.md` file per note, frontmatter plus the body as authored.')
  lines.push(
    '- `csv/notes.csv` — the same notes as a table, UTF-8 with a byte-order mark so spreadsheets open Arabic correctly.',
  )
  lines.push('- `attachments/` — files referenced by the notes, when they were part of the import.')
  lines.push('')
  lines.push('## What a readable format loses')
  lines.push('')
  for (const loss of describeMarkdownLosses()) lines.push(`- ${loss}`)
  lines.push('')
  lines.push(
    'To restore everything, import `notes.json` through the app (Import → Learning HUB archive). A readable file is for reading and for other tools; it is not a backup.',
  )
  lines.push('')
  return lines.join('\n')
}
