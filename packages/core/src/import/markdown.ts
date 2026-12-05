/**
 * Markdown / Obsidian folder import, at the file level.
 *
 * What this does, and what it deliberately does not:
 * - It reads a folder tree into pages: one `.md` file becomes one note, the
 *   folder path is kept as the note's `source_folder` property, and the YAML
 *   frontmatter becomes page properties (IPT-002 rule 1).
 * - It resolves `[[wikilinks]]` inside the imported set and degrades a link
 *   that points outside the set to plain text, keeping the original target in
 *   the report (rule 2).
 * - It finds embedded images and other files, records which ones resolve
 *   inside the folder and which are broken (rule 3).
 * - It does NOT parse the Markdown body into blocks. The block model and its
 *   Markdown mapping are bundle 1a's (`packages/core/src/blocks/markdown.ts`);
 *   this importer keeps the body verbatim so nothing is rewritten twice.
 *
 * The output is the exact input of the dry run, so the report a user confirms
 * describes the same objects the writer will create.
 */
import { EXPORT_FRONTMATTER_KEYS } from '../export/markdown'
import { decodeUtf8 } from './encoding'
import { frontmatterIssue, parseFrontmatter } from './frontmatter'
import { issue, type ImportIssue } from './types'

/** One file as the client read it (path relative to the chosen folder root). */
export interface MarkdownSourceFile {
  /** Relative path inside the folder, using forward slashes. */
  path: string
  bytes: Uint8Array
}

export interface ImportedLink {
  /** The raw target as authored, without `[[ ]]`, alias or heading. */
  target: string
  /** Source path of the page this link points at, when it resolves inside the set. */
  resolvedTo: string | null
  /** The alias text when the link had one (`[[Target|alias]]`). */
  alias: string | null
}

export interface ImportedEmbed {
  target: string
  resolvedTo: string | null
  /** True when the embed is a file (image, PDF) rather than another note. */
  isFile: boolean
}

export interface ImportedPage {
  /** Relative source path, e.g. "Projects/Alpha.md". Unique per import. */
  sourcePath: string
  /** Folder path as authored ("Projects", "" at the root). */
  folderPath: string
  /** Page title: frontmatter title, else the first H1, else the file name. */
  title: string
  /** Body with frontmatter removed and unresolved links degraded to text. */
  content: string
  properties: Record<string, string>
  links: ImportedLink[]
  embeds: ImportedEmbed[]
  /**
   * Values a page written by our own Markdown export carries in frontmatter.
   *
   * Only set for an exported page (`learninghub_id` present); undefined for a
   * page from someone else's vault, whose frontmatter is all page properties.
   */
  metadata?: ExportPageMetadata
}

/** What our export writes about a note itself, rather than about its content. */
export interface ExportPageMetadata {
  status?: string
  supertag?: string
  createdAt?: string
  updatedAt?: string
}

/**
 * True when this frontmatter came from our own export rather than from the
 * user's vault.
 *
 * The marker has to be a key no other tool writes: `learninghub_id` is ours
 * alone, and `exported_at` together with `app_version` is close enough. Without
 * this test a user's own `status:` or `title:` property would be stolen by the
 * mapping below, which is why the split is conditional and not global.
 */
export function isExportedPage(properties: Record<string, string>): boolean {
  if (properties['learninghub_id'] !== undefined) return true
  return properties['exported_at'] !== undefined && properties['app_version'] !== undefined
}

/**
 * Split our export's frontmatter into the note's own values and the page
 * properties that remain.
 *
 * `deck_id` and `linked_cards` are dropped rather than carried: a deck id means
 * nothing outside the workspace it came from, and the card list is derived from
 * the body's bullets, so keeping it would freeze a stale copy.
 */
export function splitExportedFrontmatter(properties: Record<string, string>): {
  metadata: ExportPageMetadata
  properties: Record<string, string>
  dropped: string[]
} {
  const metadata: ExportPageMetadata = {}
  const kept: Record<string, string> = {}
  const dropped: string[] = []
  for (const [key, value] of Object.entries(properties)) {
    if (key === 'status') metadata.status = value
    else if (key === 'supertag') metadata.supertag = value
    else if (key === 'created') metadata.createdAt = value
    else if (key === 'updated') metadata.updatedAt = value
    else if ((EXPORT_FRONTMATTER_KEYS as readonly string[]).includes(key)) dropped.push(key)
    else kept[key] = value
  }
  return { metadata, properties: kept, dropped }
}

export interface ImportedAttachmentFile {
  sourcePath: string
  byteSize: number
  /** True when at least one page references this file. */
  referenced: boolean
}

export interface MarkdownFolderResult {
  pages: ImportedPage[]
  attachments: ImportedAttachmentFile[]
  issues: ImportIssue[]
  /** Files that could not be read at all, with the reason. */
  skipped: { path: string; reason: string }[]
  /** Total input size in bytes, so the report can say how big the import is. */
  totalBytes: number
  attachmentBytes: number
}

export interface MarkdownImportOptions {
  /** Directory names ignored at any depth. */
  ignoreDirs?: readonly string[]
  /** Safety cap; a folder with more files than this is refused with an issue. */
  maxFiles?: number
}

/** Obsidian's own config and trash, plus VCS and dependency folders. */
export const DEFAULT_IGNORED_DIRS = ['.obsidian', '.trash', '.git', '.stfolder', 'node_modules']

export const DEFAULT_MAX_FILES = 5000

/**
 * Normalize a relative path. Returns null for anything that could escape the
 * chosen folder (absolute paths, `..` segments, drive letters): an import must
 * never read or write outside the tree the user picked.
 */
export function normalizeSourcePath(raw: string): string | null {
  const cleaned = raw.replace(/\\/g, '/').replace(/^\.\//, '').trim()
  if (cleaned === '' || cleaned.startsWith('/') || /^[A-Za-z]:/.test(cleaned)) return null
  const parts: string[] = []
  for (const part of cleaned.split('/')) {
    if (part === '' || part === '.') continue
    if (part === '..') return null
    parts.push(part)
  }
  return parts.length === 0 ? null : parts.join('/')
}

function dirName(path: string): string {
  const slash = path.lastIndexOf('/')
  return slash === -1 ? '' : path.slice(0, slash)
}

function baseName(path: string): string {
  const slash = path.lastIndexOf('/')
  return slash === -1 ? path : path.slice(slash + 1)
}

function isIgnored(path: string, ignoreDirs: readonly string[]): boolean {
  const parts = path.split('/')
  // Every directory segment is checked; the file name itself is not a dir.
  for (let i = 0; i < parts.length - 1; i += 1) {
    if (ignoreDirs.includes(parts[i] ?? '')) return true
  }
  return false
}

/** The first ATX heading line, used as a title when frontmatter has none. */
export function firstHeading(body: string): string | null {
  for (const line of body.split('\n')) {
    const match = /^#\s+(.+?)\s*$/.exec(line)
    if (match) return (match[1] ?? '').trim()
    // Stop at the first non-empty, non-heading line: a `#` inside a paragraph
    // is not the page title.
    if (line.trim() !== '') break
  }
  return null
}

/** Title from frontmatter, first heading, or the file name, in that order. */
export function deriveTitle(
  path: string,
  properties: Record<string, string>,
  body: string,
): string {
  const fromFrontmatter = (properties['title'] ?? properties['name'] ?? '').trim()
  if (fromFrontmatter !== '') return fromFrontmatter
  const heading = firstHeading(body)
  if (heading) return heading
  const base = baseName(path).replace(/\.md$/i, '').trim()
  return base === '' ? 'Untitled' : base
}

/** Case-insensitive key used to resolve a wikilink target to a page. */
function linkKey(value: string): string {
  return value.trim().toLowerCase()
}

/** Strip an Obsidian heading/block anchor: "Note#Heading" -> "Note". */
function stripAnchor(target: string): string {
  const hash = target.indexOf('#')
  return hash === -1 ? target : target.slice(0, hash)
}

/**
 * Import a folder of Markdown files.
 *
 * Two passes, because links may point forward: pass one reads every file and
 * builds the title index; pass two rewrites links now that every target is
 * known. Nothing here writes to a database.
 */
export function importMarkdownFolder(
  files: readonly MarkdownSourceFile[],
  opts: MarkdownImportOptions = {},
): MarkdownFolderResult {
  const ignoreDirs = opts.ignoreDirs ?? DEFAULT_IGNORED_DIRS
  const maxFiles = opts.maxFiles ?? DEFAULT_MAX_FILES
  const issues: ImportIssue[] = []
  const skipped: { path: string; reason: string }[] = []
  const attachments: ImportedAttachmentFile[] = []
  const pages: ImportedPage[] = []
  let totalBytes = 0
  let attachmentBytes = 0

  const usable: { path: string; bytes: Uint8Array }[] = []
  for (const file of files) {
    const normalized = normalizeSourcePath(file.path)
    if (!normalized) {
      skipped.push({ path: file.path, reason: 'path escapes the chosen folder' })
      continue
    }
    if (isIgnored(normalized, ignoreDirs)) continue
    usable.push({ path: normalized, bytes: file.bytes })
  }
  if (usable.length > maxFiles) {
    return {
      pages: [],
      attachments: [],
      issues: [
        issue(
          'error',
          'too-many-files',
          '',
          `this folder has ${usable.length} files, more than the ${maxFiles} an import accepts; pick a smaller folder`,
        ),
      ],
      skipped,
      totalBytes: 0,
      attachmentBytes: 0,
    }
  }

  // Pass 1: read files, split frontmatter, decide titles, collect attachments.
  interface Draft {
    path: string
    folderPath: string
    title: string
    body: string
    properties: Record<string, string>
    metadata?: ExportPageMetadata
  }
  const drafts: Draft[] = []
  let exportedPages = 0
  for (const file of usable) {
    totalBytes += file.bytes.byteLength
    const lower = file.path.toLowerCase()
    if (!lower.endsWith('.md') && !lower.endsWith('.markdown')) {
      attachments.push({
        sourcePath: file.path,
        byteSize: file.bytes.byteLength,
        referenced: false,
      })
      attachmentBytes += file.bytes.byteLength
      continue
    }
    const decoded = decodeUtf8(file.bytes)
    if (!decoded.ok) {
      skipped.push({ path: file.path, reason: decoded.reason ?? 'not valid UTF-8' })
      issues.push(issue('warning', 'encoding', file.path, decoded.reason ?? 'not valid UTF-8'))
      continue
    }
    const parsed = parseFrontmatter(decoded.text)
    const frontmatterProblem = frontmatterIssue(file.path, parsed)
    if (frontmatterProblem) issues.push(frontmatterProblem)
    const structuredKeys = parsed.structuredKeys.filter(
      (key) => !(EXPORT_FRONTMATTER_KEYS as readonly string[]).includes(key),
    )
    if (structuredKeys.length > 0) {
      issues.push(
        issue(
          'info',
          'frontmatter-structured',
          file.path,
          `kept ${structuredKeys.join(', ')} as JSON text: page properties are flat values`,
        ),
      )
    }
    const title = deriveTitle(file.path, parsed.properties, parsed.body)
    // Our own export carries the note's own values in frontmatter. Reading them
    // as page properties is what made an export/import round trip lose the
    // status, the supertag and both timestamps (see the round-trip test).
    const exported = isExportedPage(parsed.properties)
    const split = exported
      ? splitExportedFrontmatter(parsed.properties)
      : { metadata: undefined, properties: parsed.properties, dropped: [] }
    if (exported) exportedPages += 1
    drafts.push({
      path: file.path,
      folderPath: dirName(file.path),
      title,
      body: parsed.body,
      properties: split.properties,
      ...(split.metadata ? { metadata: split.metadata } : {}),
    })
  }

  // Titles must be unique across the import: note links resolve by exact title,
  // so two pages named "Meeting" would make every [[Meeting]] ambiguous.
  const usedTitles = new Map<string, string>()
  for (const draft of drafts) {
    const base = draft.title
    let title = base
    let n = 2
    while (usedTitles.has(linkKey(title))) {
      title = `${base} (${n})`
      n += 1
    }
    if (title !== base) {
      issues.push(
        issue(
          'warning',
          'title-collision',
          draft.path,
          `another page is already titled "${base}"; this one became "${title}"`,
        ),
      )
    }
    usedTitles.set(linkKey(title), draft.path)
    draft.title = title
  }

  // Resolution index: title, path without extension, and file name all point at
  // the same page, which is what Obsidian users expect.
  const pageByKey = new Map<string, string>()
  const titleByPath = new Map<string, string>()
  for (const draft of drafts) {
    titleByPath.set(draft.path, draft.title)
    pageByKey.set(linkKey(draft.title), draft.path)
    pageByKey.set(linkKey(draft.path.replace(/\.(md|markdown)$/i, '')), draft.path)
    const base = baseName(draft.path).replace(/\.(md|markdown)$/i, '')
    if (!pageByKey.has(linkKey(base))) pageByKey.set(linkKey(base), draft.path)
  }
  const attachmentByKey = new Map<string, ImportedAttachmentFile>()
  for (const attachment of attachments) {
    attachmentByKey.set(linkKey(attachment.sourcePath), attachment)
    const base = baseName(attachment.sourcePath)
    if (!attachmentByKey.has(linkKey(base))) attachmentByKey.set(linkKey(base), attachment)
  }

  // Pass 2: rewrite links and embeds now that every target is known.
  for (const draft of drafts) {
    const links: ImportedLink[] = []
    const embeds: ImportedEmbed[] = []
    const content = rewriteLinks(draft, {
      pageByKey,
      titleByPath,
      attachmentByKey,
      issues,
      links,
      embeds,
    })
    pages.push({
      sourcePath: draft.path,
      folderPath: draft.folderPath,
      title: draft.title,
      content,
      properties: draft.properties,
      links,
      embeds,
      ...(draft.metadata ? { metadata: draft.metadata } : {}),
    })
  }

  if (exportedPages > 0) {
    issues.push(
      issue(
        'info',
        'notes-export',
        '',
        `${exportedPages} page(s) came from a Learning HUB export: status, supertag and both timestamps are restored to the note. deck_id and linked_cards are not carried - a deck id means nothing outside the workspace it came from, and the card list is rebuilt from the page's bullets.`,
      ),
    )
  }

  return { pages, attachments, issues, skipped, totalBytes, attachmentBytes }
}

/**
 * Rewrite `[[wikilinks]]` and `![[embeds]]` in one body.
 *
 * - A wikilink that resolves becomes `[[Resolved Title]]` (alias and anchor
 *   preserved), so the note writer can create `note_links` from exact titles.
 * - A wikilink that does not resolve becomes its display text, and the report
 *   keeps the original target so nothing is lost silently (IPT-002 rule 2).
 * - An embed that resolves to a file is left as authored and recorded; the
 *   media store does not exist yet, so rewriting the path would invent a
 *   location. An embed that does not resolve is reported (rule 3).
 */
function rewriteLinks(
  draft: { path: string; body: string },
  ctx: {
    pageByKey: Map<string, string>
    titleByPath: Map<string, string>
    attachmentByKey: Map<string, ImportedAttachmentFile>
    issues: ImportIssue[]
    links: ImportedLink[]
    embeds: ImportedEmbed[]
  },
): string {
  const pattern = /(!?)\[\[([^\[\]]+?)\]\]/g
  return draft.body.replace(pattern, (whole, bang: string, inner: string) => {
    const raw = inner.trim()
    if (raw === '') return whole
    const pipe = raw.indexOf('|')
    const targetPart = pipe === -1 ? raw : raw.slice(0, pipe)
    const alias = pipe === -1 ? null : raw.slice(pipe + 1).trim()
    const anchorIndex = targetPart.indexOf('#')
    const anchor = anchorIndex === -1 ? '' : targetPart.slice(anchorIndex)
    const target = stripAnchor(targetPart).trim()
    if (target === '') return whole

    if (bang === '!') {
      const attachment = ctx.attachmentByKey.get(linkKey(target))
      const page = attachment ? null : ctx.pageByKey.get(linkKey(target))
      const resolvedTo = attachment?.sourcePath ?? page ?? null
      if (attachment) attachment.referenced = true
      if (!resolvedTo) {
        ctx.issues.push(
          issue(
            'warning',
            'broken-embed',
            draft.path,
            `embedded file "${target}" is not inside the imported folder; the reference is kept as written`,
          ),
        )
      }
      ctx.embeds.push({ target, resolvedTo, isFile: Boolean(attachment) })
      return whole
    }

    const resolved = ctx.pageByKey.get(linkKey(target))
    const linkTitle = resolved ? (ctx.titleByPath.get(resolved) ?? target) : null
    if (!resolved || !linkTitle) {
      ctx.issues.push(
        issue(
          'warning',
          'unresolved-link',
          draft.path,
          `link target "${target}" is not in this folder; it became plain text`,
        ),
      )
      ctx.links.push({ target, resolvedTo: null, alias })
      return alias && alias !== '' ? alias : target
    }
    ctx.links.push({ target, resolvedTo: resolved, alias })
    const display = alias && alias !== '' ? `|${alias}` : ''
    return `[[${linkTitle}${anchor}${display}]]`
  })
}
