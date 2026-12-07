/**
 * Plan a vault import: read an archive, decide what pages, attachments and canvases
 * it holds, and rewrite every link so it points at the new ids.
 *
 * This module only PLANS. It reads the zip (through the bounded reader, so a
 * hostile archive cannot exhaust memory) and returns plain data. The db layer
 * writes the plan in one transaction. Because the plan is data, the same plan can be
 * shown in a preview, fingerprinted, and written later, and the preview is exactly
 * what gets written.
 *
 * Reading rules, in the order they apply:
 *   1. Paths are normalized; anything that escapes the archive is skipped.
 *      Obsidian's `.obsidian/`, `.trash/`, `__MACOSX/` and dot files are ignored.
 *   2. A single top folder shared by every entry (a zipped vault folder) is removed.
 *   3. `.md` files are pages, `.canvas` files are canvases, everything else is an
 *      attachment (up to the size limit).
 *   4. Folders become parent pages: `A/B.md` is a child of `A.md` (or of `A/A.md`,
 *      the folder-note convention). A folder with no note of that name gets an empty
 *      placeholder page so the tree shape survives.
 *   5. Frontmatter: `lh-id` keeps the page id, `title` and `aliases` are read,
 *      reserved keys never become properties, the rest become properties.
 *   6. Links: `[[wikilinks]]` resolve by full path, then by shortest unique name,
 *      then by alias, then by title. Embeds of attachments become image blocks that
 *      point at the stored file.
 */
import { openBoundedZip, ArchiveLimitError, type ArchiveLimits } from '../archive-limits'
import { newBlockId } from '../blocks/ids'
import { parseFrontmatter } from '../import/frontmatter'
import { bytesFingerprint, canonicalJson, fnv1a64 } from '../export/hash'
import { normalizePageTarget } from '../pages/links'
import { stripObsidianComments } from './comments'
import { normalizeObsidianSyntax } from './syntax'
import { EMBED_LINE, lineStarts, quoteEmbed, sliceForEmbed } from './note-embeds'
import { strFromU8 } from 'fflate'
import {
  FILE_SRC_SCHEME,
  VAULT_FRONTMATTER_KEYS,
  VAULT_MANIFEST_PATH,
  type VaultIssue,
} from './types'
import {
  decodePathFromLink,
  encodePathForLink,
  extensionOf,
  resolveRelative,
  splitPath,
  stemOf,
} from './paths'
import { codeRanges, findLinks, embedWidth, rewriteLinks, type WikiLink } from './wikilinks'
import { MAX_ATTACHMENT_BYTES, mimeForName } from './mime'
import { parseJsonCanvas } from './jsoncanvas'
import { fromJsonCanvas, type CanvasDoc } from './canvas-model'

const MiB = 1024 * 1024
export const VAULT_IMPORT_LIMITS: ArchiveLimits = {
  maxInputBytes: 48 * MiB,
  maxEntryBytes: 16 * MiB,
  maxEntries: 20_000,
  maxTotalBytes: 192 * MiB,
}
/** Page bodies larger than this are refused (the page route allows 500k characters). */
export const MAX_VAULT_PAGE_CHARS = 500_000

export type ExistingPolicy = 'skip' | 'overwrite' | 'copy'

export interface VaultImportOptions {
  /** What to do when `lh-id` names a page that already exists in the workspace. Default `skip`. */
  onExisting?: ExistingPolicy
  /** Ids of live pages that already exist in the target workspace. */
  existingPageIds?: ReadonlySet<string>
  /**
   * Ids that are taken but cannot be edited here: pages of another workspace and trashed pages.
   * Page ids are unique across the whole database, so a page that carries one of these ids
   * gets a fresh id instead.
   */
  blockedPageIds?: ReadonlySet<string>
  /** Title of an existing page to attach new top-level pages under; null for the root. */
  parentId?: string | null
  /** Id factory, replaceable in tests. */
  newId?: () => string
  limits?: ArchiveLimits
}

export interface PlannedPage {
  id: string
  /** Archive path of the source file ('' for a placeholder folder page). */
  path: string
  /** Planned parent id, an existing page id, or null. */
  parentId: string | null
  title: string
  icon: string | null
  kind: string
  locked: boolean
  aliases: string[]
  properties: Record<string, string>
  /** Body Markdown with links already rewritten to the app's forms. */
  markdown: string
  createdAt: number | null
  updatedAt: number | null
  action: 'create' | 'overwrite' | 'skip'
  /** True for the empty parent created for a folder that has no note. */
  placeholder: boolean
}
export interface PlannedFile {
  id: string
  path: string
  name: string
  mime: string
  bytes: Uint8Array
  /** True when a page or canvas refers to it. */
  referenced: boolean
}
export interface PlannedCanvas {
  id: string
  path: string
  title: string
  doc: CanvasDoc
}
export interface VaultPlan {
  pages: PlannedPage[]
  files: PlannedFile[]
  canvases: PlannedCanvas[]
  /** Files dropped because another file in the archive has the same bytes. */
  dedupedFiles: number
  issues: VaultIssue[]
  skipped: { path: string; reason: string }[]
  /** Counts of links by outcome, for the preview. */
  links: { resolved: number; unresolved: number; embeds: number; missingEmbeds: number }
  /** Changes whenever anything the write would do changes. Used to refuse a stale commit. */
  fingerprint: string
  totalBytes: number
}

export class VaultReadError extends Error {
  constructor(message: string) {
    super(message)
    this.name = 'VaultReadError'
  }
}

const RESERVED = new Set<string>(VAULT_FRONTMATTER_KEYS)
const ULID = /^[0-9A-HJKMNP-TV-Z]{26}$/
const IGNORED_DIRS = new Set([
  '.obsidian',
  '.trash',
  '.git',
  '__MACOSX',
  'node_modules',
  '.stfolder',
])

interface Source {
  path: string
  bytes: Uint8Array
}

/** Drop a shared top folder, and entries that must never be read. */
function collectSources(
  zip: ReturnType<typeof openBoundedZip>,
  skipped: VaultPlan['skipped'],
): Source[] {
  const names: string[] = []
  for (const name of zip.names) {
    if (name.endsWith('/')) continue
    const parts = name.split('/')
    if (parts.some((p) => p === '..' || p === '')) {
      skipped.push({ path: name, reason: 'path escapes the archive' })
      continue
    }
    if (/^[A-Za-z]:/.test(name)) {
      skipped.push({ path: name, reason: 'path escapes the archive' })
      continue
    }
    names.push(name)
  }
  const usable = names.filter((n) => {
    const parts = n.split('/')
    if (parts.slice(0, -1).some((p) => IGNORED_DIRS.has(p))) return false
    const base = parts[parts.length - 1] as string
    if (base.startsWith('.') || base === 'Thumbs.db') return false
    return n !== VAULT_MANIFEST_PATH
  })
  // A zipped vault folder has one top folder around everything.
  const tops = new Set(usable.map((n) => n.split('/')[0]))
  const strip = tops.size === 1 && usable.every((n) => n.includes('/')) ? `${[...tops][0]}/` : ''
  return usable.map((n) => ({ path: strip ? n.slice(strip.length) : n, bytes: zip.read(n) }))
}

function parseTime(value: string | undefined): number | null {
  if (!value) return null
  const ms = Date.parse(value)
  return Number.isFinite(ms) && ms > 0 ? ms : null
}

function splitList(value: string | undefined): string[] {
  if (!value) return []
  return value
    .split(',')
    .map((s) => s.trim())
    .filter(Boolean)
}

/** Read an archive and plan the import. Throws `VaultReadError` only when the zip itself is unusable. */
export function planVaultImport(bytes: Uint8Array, opts: VaultImportOptions = {}): VaultPlan {
  const newId = opts.newId ?? (() => newBlockId())
  const existing = opts.existingPageIds ?? new Set<string>()
  const policy = opts.onExisting ?? 'skip'
  const blocked = opts.blockedPageIds ?? new Set<string>()
  const issues: VaultIssue[] = []
  const skipped: VaultPlan['skipped'] = []

  let sources: Source[]
  try {
    sources = collectSources(openBoundedZip(bytes, opts.limits ?? VAULT_IMPORT_LIMITS), skipped)
  } catch (e) {
    if (e instanceof ArchiveLimitError) throw new VaultReadError(e.message)
    throw e
  }
  const totalBytes = sources.reduce((n, s) => n + s.bytes.length, 0)

  const mdSources = sources.filter((s) => ['md', 'markdown'].includes(extensionOf(s.path)))
  const canvasSources = sources.filter((s) => extensionOf(s.path) === 'canvas')
  const fileSources = sources.filter(
    (s) => !['md', 'markdown', 'canvas'].includes(extensionOf(s.path)),
  )

  // ── Attachments ───────────────────────────────────────────────────────────
  const files: PlannedFile[] = []
  const fileByPath = new Map<string, PlannedFile>()
  const filesByName = new Map<string, PlannedFile[]>()
  for (const s of fileSources) {
    if (s.bytes.length > MAX_ATTACHMENT_BYTES) {
      skipped.push({ path: s.path, reason: 'file is larger than the attachment limit' })
      continue
    }
    const name = splitPath(s.path)[1]
    const f: PlannedFile = {
      id: newId(),
      path: s.path,
      name,
      mime: mimeForName(name),
      bytes: s.bytes,
      referenced: false,
    }
    files.push(f)
    fileByPath.set(s.path.toLowerCase(), f)
    const list = filesByName.get(name.toLowerCase()) ?? []
    list.push(f)
    filesByName.set(name.toLowerCase(), list)
  }

  // ── Pages: first pass reads files and frontmatter ─────────────────────────
  interface Draft {
    path: string
    body: string
    /** Body without comments but with block ids, for `![[Note#^id]]` embeds. */
    raw: string
    fm: ReturnType<typeof parseFrontmatter>
    id: string
    action: PlannedPage['action']
    title: string
  }
  const drafts: Draft[] = []
  const takenIds = new Set<string>()
  for (const s of mdSources) {
    let text = strFromU8(s.bytes)
    if (text.length > MAX_VAULT_PAGE_CHARS) {
      skipped.push({ path: s.path, reason: 'page is longer than 500,000 characters' })
      continue
    }
    text = text.replace(/^\uFEFF/, '')
    const fm = parseFrontmatter(text)
    if (fm.error)
      issues.push({
        severity: 'warning',
        path: s.path,
        message: `Frontmatter could not be read: ${fm.error}`,
      })
    const declared = fm.properties['lh-id']
    let id: string
    let action: PlannedPage['action'] = 'create'
    if (declared && ULID.test(declared) && !takenIds.has(declared) && !blocked.has(declared)) {
      if (existing.has(declared)) {
        if (policy === 'copy') id = newId()
        else {
          id = declared
          action = policy
        }
      } else id = declared
    } else id = newId()
    takenIds.add(id)
    const title = (fm.properties['title'] ?? '').trim() || stemOf(s.path) || 'Untitled'
    // Obsidian `%%comments%%` are author-only notes: drop them before reading links.
    drafts.push({
      path: s.path,
      body: normalizeObsidianSyntax(stripObsidianComments(fm.body)),
      raw: stripObsidianComments(fm.body),
      fm,
      id,
      action,
      title,
    })
  }

  // ── Tree: folders become parents ──────────────────────────────────────────
  const draftByPath = new Map(drafts.map((d) => [d.path.toLowerCase(), d]))
  const placeholders = new Map<string, PlannedPage>()
  // Flat vaults keep the tree in `lh-parent`. It only applies to a note in the root folder, and
  // only when it names another note of this archive without making a loop.
  const idByPath = new Map(drafts.map((d) => [d.path.toLowerCase(), d.id]))
  const declaredParent = new Map<string, string>()
  const idsInArchive = new Set(drafts.map((d) => d.id))
  for (const d of drafts) {
    const raw = d.fm.properties['lh-parent']
    if (raw && ULID.test(raw) && raw !== d.id && idsInArchive.has(raw) && !splitPath(d.path)[0])
      declaredParent.set(d.id, raw)
  }
  // Decide on the loop members first, then drop them together; dropping one at a time would
  // let the other half of a two-page loop look like a valid chain.
  const looping = [...declaredParent.keys()].filter((id) => {
    // Walk up; a chain longer than the page count can only be a loop.
    let cur: string | undefined = id
    for (let i = 0; cur !== undefined && i <= declaredParent.size; i++)
      cur = declaredParent.get(cur)
    return cur !== undefined
  })
  for (const id of looping) declaredParent.delete(id)
  const parentOf = (path: string): string | null => {
    const [folder] = splitPath(path)
    if (folder === '') {
      const own = idByPath.get(path.toLowerCase())
      return (own && declaredParent.get(own)) || (opts.parentId ?? null)
    }
    const name = splitPath(folder)[1]
    const note = draftByPath.get(`${folder}.md`.toLowerCase())
    if (note && note.path.toLowerCase() !== path.toLowerCase()) return note.id
    // Folder-note convention: A/A.md is the note for folder A.
    const inner = draftByPath.get(`${folder}/${name}.md`.toLowerCase())
    if (inner && inner.path.toLowerCase() !== path.toLowerCase()) return inner.id
    const key = folder.toLowerCase()
    let ph = placeholders.get(key)
    if (!ph) {
      ph = {
        id: newId(),
        path: '',
        parentId: null,
        title: name,
        icon: null,
        kind: 'doc',
        locked: false,
        aliases: [],
        properties: {},
        markdown: '',
        createdAt: null,
        updatedAt: null,
        action: 'create',
        placeholder: true,
      }
      placeholders.set(key, ph)
      ph.parentId = parentOf(folder)
      issues.push({
        severity: 'info',
        path: folder,
        message: 'Folder has no note of the same name, so an empty page was created for it',
      })
    }
    return ph.id
  }

  // ── Link resolution tables ────────────────────────────────────────────────
  const pageByPathNoExt = new Map<string, Draft>()
  const pagesByStem = new Map<string, Draft[]>()
  const pagesByName = new Map<string, Draft[]>()
  for (const d of drafts) {
    pageByPathNoExt.set(d.path.replace(/\.(md|markdown)$/i, '').toLowerCase(), d)
    const stem = stemOf(d.path).toLowerCase()
    pagesByStem.set(stem, [...(pagesByStem.get(stem) ?? []), d])
    const aliases = splitList(d.fm.properties['aliases'])
    for (const name of [d.title, ...aliases]) {
      const key = normalizePageTarget(name)
      pagesByName.set(key, [...(pagesByName.get(key) ?? []), d])
    }
  }
  const titleCounts = new Map<string, number>()
  for (const d of drafts)
    titleCounts.set(
      normalizePageTarget(d.title),
      (titleCounts.get(normalizePageTarget(d.title)) ?? 0) + 1,
    )

  const stats = { resolved: 0, unresolved: 0, embeds: 0, missingEmbeds: 0 }

  /** Resolve a wikilink target written in `from` to a page draft. */
  const findPage = (target: string, from: string): Draft | null => {
    const clean = decodePathFromLink(target)
      .replace(/\.(md|markdown)$/i, '')
      .replace(/^\/+/, '')
    if (clean === '') return null
    const exact = pageByPathNoExt.get(clean.toLowerCase())
    if (exact) return exact
    const rel = resolveRelative(from, clean)
    if (rel) {
      const viaRel = pageByPathNoExt.get(rel.toLowerCase())
      if (viaRel) return viaRel
    }
    // Shortest path: a suffix of the full path, as Obsidian resolves `[[Folder/Note]]`.
    const low = clean.toLowerCase()
    const stemHits = (pagesByStem.get(splitPath(low)[1] as string) ?? []).filter((d) =>
      d.path
        .replace(/\.(md|markdown)$/i, '')
        .toLowerCase()
        .endsWith(low),
    )
    if (stemHits.length === 1) return stemHits[0] as Draft
    if (stemHits.length > 1) {
      // Prefer the one in the same folder, else the shortest path, which is Obsidian's tiebreak.
      const folder = splitPath(from)[0].toLowerCase()
      return (
        stemHits.find((d) => splitPath(d.path)[0].toLowerCase() === folder) ??
        [...stemHits].sort((a, b) => a.path.length - b.path.length)[0] ??
        null
      )
    }
    const byName = pagesByName.get(normalizePageTarget(clean))
    return byName && byName.length === 1 ? (byName[0] as Draft) : null
  }
  const findFile = (target: string, from: string): PlannedFile | null => {
    const clean = decodePathFromLink(target).replace(/^\/+/, '')
    const direct = fileByPath.get(clean.toLowerCase())
    if (direct) return direct
    const rel = resolveRelative(from, clean)
    const viaRel = rel ? fileByPath.get(rel.toLowerCase()) : undefined
    if (viaRel) return viaRel
    const name = splitPath(clean)[1].toLowerCase()
    const hits = (filesByName.get(name) ?? []).filter((f) =>
      f.path.toLowerCase().endsWith(clean.toLowerCase()),
    )
    if (hits.length >= 1) {
      // Same folder first, then the shortest path: the tiebreak `findPage` above documents as
      // Obsidian's, and the one a file link has to share with a page link. `hits[0]` was archive
      // order, so the same vault could point one link at `b/Note.png` and another at
      // `a/deep/Note.png` depending on which entry the zip listed first.
      const folder = splitPath(from)[0].toLowerCase()
      return (
        hits.find((f) => splitPath(f.path)[0].toLowerCase() === folder) ??
        [...hits].sort((a, b) => a.path.length - b.path.length)[0] ??
        null
      )
    }
    return null
  }

  /** Alt text for an image block; characters that would end the Markdown are escaped. */
  const altText = (s: string) => s.replace(/[\\\[\]]/g, (c) => `\\${c}`)

  /**
   * Obsidian can write note links as plain Markdown: `[text](Folder/Other%20Note.md#Heading)`.
   * When the target is a note in this archive, turn the link into the wikilink
   * `[[Folder/Other Note#Heading|text]]`, so the one wikilink path below resolves it, keeps
   * the words, and handles duplicate titles. A link to anything else is left as it is.
   */
  const mdLinksToWikilinks = (d: Draft): string => {
    if (!/\]\([^)]*\.(?:md|markdown)/i.test(d.body)) return d.body
    const code = codeRanges(d.body)
    return d.body.replace(
      /(!?)\[([^\]\n]*)\]\(<?([^)\s>]+\.(?:md|markdown))(#[^)\s>]*)?>?\)/gi,
      (
        m: string,
        bang: string,
        text: string,
        path: string,
        anchor: string | undefined,
        at: number,
      ) => {
        if (bang || code.some(([x, y]) => at >= x && at < y)) return m
        if (/^[a-z][a-z0-9+.-]*:/i.test(path)) return m // http:, mailto: ...
        const page = findPage(path, d.path)
        if (!page) return m
        const target = page.path.replace(/\.(md|markdown)$/i, '')
        if (/[|\][\n#]/.test(target) || /[|\][\n]/.test(text)) return m
        const hash = anchor ? decodePathFromLink(anchor) : ''
        if (/[|\][\n]/.test(hash)) return m
        const label = text.trim()
        return `[[${target}${hash}${label ? `|${label}` : ''}]]`
      },
    )
  }

  /**
   * Copy the text of an embedded note in where `![[Note]]` stood on its own line. See
   * note-embeds.ts. An embed that cannot be cut (anchor not found, text too long, the page
   * embeds itself) is left for the link rewriter, which turns it into a plain link.
   */
  const inlineNoteEmbeds = (d: Draft, body: string): string => {
    if (!body.includes('![[')) return body
    const code = codeRanges(body)
    const starts = lineStarts(body)
    return body
      .split('\n')
      .map((line, i) => {
        const m = EMBED_LINE.exec(line)
        if (!m || code.some(([a, b]) => (starts[i] ?? 0) >= a && (starts[i] ?? 0) < b)) return line
        const target = m[1] as string
        if (findFile(target, d.path)) return line
        const page = findPage(target, d.path)
        if (!page || page === d) return line
        const slice = sliceForEmbed(page.raw, m[2])
        if (slice === null) return line
        stats.resolved += 1
        issues.push({
          severity: 'info',
          path: d.path,
          message: `Embedded note "${page.title}" was copied in as a quote`,
        })
        const head = /[|\][\n]/.test(page.title)
          ? page.title.replace(/[|\][\n]/g, ' ')
          : `[[${page.title}]]`
        // The copy moves to another folder: make its relative image and note links absolute.
        const moved = mdLinksToWikilinks({ ...page, body: normalizeObsidianSyntax(slice) }).replace(
          /!\[([^\]\n]*)\]\(<?([^)\s>]+)>?\)/g,
          (m: string, alt: string, src: string) => {
            if (/^[a-z][a-z0-9+.-]*:/i.test(src)) return m
            const file = findFile(src, page.path)
            return file ? `![${alt}](${encodePathForLink(file.path)})` : m
          },
        )
        return quoteEmbed(head, moved)
      })
      .join('\n')
  }

  const rewriteBody = (d: Draft): string =>
    rewriteLinks(
      mdLinksToWikilinks({ ...d, body: inlineNoteEmbeds(d, d.body) }),
      (link: WikiLink) => {
        if (link.kind === 'wikilink') {
          if (link.target === '') return null // [[#Heading]]: a link inside the page, kept as text
          const page = findPage(link.target, d.path)
          if (!page) {
            stats.unresolved += 1
            // Keep a plain `[[Name]]`: it resolves later if a page with that title appears.
            const label = link.alias ? `|${link.alias}` : ''
            return /[|\][\n]/.test(link.target) ? null : `[[${link.target}${label}]]`
          }
          stats.resolved += 1
          // Keep the words the author used: an alias, or the alias name that reached the page.
          const viaName =
            normalizePageTarget(link.target) !== normalizePageTarget(page.title) &&
            !link.target.includes('/')
              ? link.target
              : ''
          const shown =
            link.alias ||
            (link.anchor ? `${page.title} > ${link.anchor.replace(/^\^/, '')}` : viaName)
          const unique = (titleCounts.get(normalizePageTarget(page.title)) ?? 0) === 1
          const safeTitle = !/[|\][\n]/.test(page.title)
          if (unique && safeTitle)
            return shown && shown !== page.title
              ? `[[${page.title}|${shown.replace(/[|\][\n]/g, ' ')}]]`
              : `[[${page.title}]]`
          // Duplicate or awkward title: point by id. The reader turns this comment into a page mention.
          const ref = {
            kind: 'page',
            pageId: page.id,
            title: page.title,
            ...(shown ? { alias: shown } : {}),
          }
          return `<!--lh:ref ${JSON.stringify(ref).replace(/-/g, '\\u002d').replace(/>/g, '\\u003e')}-->`
        }
        if (link.kind === 'embed') {
          const file = findFile(link.target, d.path)
          if (file) {
            stats.embeds += 1
            file.referenced = true
            const alt = embedWidth(link.alias) === null && link.alias ? link.alias : file.name
            return `![${altText(alt)}](${FILE_SRC_SCHEME}${file.id})`
          }
          const page = findPage(link.target, d.path)
          if (page) {
            stats.resolved += 1
            issues.push({
              severity: 'info',
              path: d.path,
              message: `Embedded note "${page.title}" became a link`,
            })
            return `[[${page.title}]]`
          }
          stats.missingEmbeds += 1
          issues.push({
            severity: 'warning',
            path: d.path,
            message: `Embed "${link.target}" was not found in the archive`,
          })
          return null
        }
        // Standard Markdown image.
        if (
          /^(https?:|data:|mailto:)/i.test(link.target) ||
          link.target.startsWith(FILE_SRC_SCHEME)
        )
          return null
        const file = findFile(link.target, d.path)
        if (!file) {
          stats.missingEmbeds += 1
          issues.push({
            severity: 'warning',
            path: d.path,
            message: `Image "${link.target}" was not found in the archive`,
          })
          return null
        }
        stats.embeds += 1
        file.referenced = true
        return `![${altText(link.alias || file.name)}](${FILE_SRC_SCHEME}${file.id})`
      },
    )

  // ── Build planned pages ───────────────────────────────────────────────────
  const planned: PlannedPage[] = []
  for (const d of drafts) {
    const props: Record<string, string> = {}
    for (const [k, v] of Object.entries(d.fm.properties))
      if (!RESERVED.has(k.toLowerCase())) props[k] = v
    const lockedRaw = (d.fm.properties['lh-locked'] ?? '').toLowerCase()
    planned.push({
      id: d.id,
      path: d.path,
      parentId: parentOf(d.path),
      title: d.title.slice(0, 4096),
      icon: d.fm.properties['icon']?.slice(0, 16) || null,
      kind: ['doc', 'template', 'layout'].includes(d.fm.properties['lh-kind'] ?? '')
        ? (d.fm.properties['lh-kind'] as string)
        : 'doc',
      locked: lockedRaw === 'true',
      aliases: splitList(d.fm.properties['aliases']),
      properties: props,
      markdown: rewriteBody(d),
      createdAt: parseTime(d.fm.properties['created']),
      updatedAt: parseTime(d.fm.properties['updated']),
      action: d.action,
      placeholder: false,
    })
  }
  // Placeholders may chain (A/B/C.md with neither A.md nor B.md), so parents are created on demand above.
  const all = [...placeholders.values(), ...planned]
  // Parents first, so the writer can insert in order. Depth is counted along parent links.
  const byId = new Map(all.map((p) => [p.id, p]))
  const depthOf = (p: PlannedPage): number => {
    let n = 0
    let cur: PlannedPage | undefined = p
    const seen = new Set<string>()
    while (cur && cur.parentId && byId.has(cur.parentId) && !seen.has(cur.id)) {
      seen.add(cur.id)
      cur = byId.get(cur.parentId)
      n += 1
    }
    return n
  }
  const ordered = all
    .map((p, i) => ({ p, d: depthOf(p), i }))
    .sort((a, b) => a.d - b.d || a.i - b.i)
    .map((x) => x.p)
  // A cycle (A.md inside A/ pointing both ways) cannot happen from paths, but guard the writer anyway.
  for (const p of ordered) if (p.parentId === p.id) p.parentId = null

  // ── Canvases ──────────────────────────────────────────────────────────────
  const pageIdByPath = new Map<string, string>()
  for (const d of drafts) pageIdByPath.set(d.path.toLowerCase(), d.id)
  const canvases: PlannedCanvas[] = []
  for (const s of canvasSources) {
    const parsed = parseJsonCanvas(strFromU8(s.bytes))
    for (const i of parsed.issues)
      issues.push({ severity: i.severity, path: s.path, message: i.message })
    const doc = fromJsonCanvas(parsed.canvas, {
      pageIdForPath: (p) => {
        const clean = decodePathFromLink(p).replace(/^\/+/, '')
        if (!/\.(md|markdown)$/i.test(clean)) return null
        return pageIdByPath.get(clean.toLowerCase()) ?? findPage(clean, s.path)?.id ?? null
      },
      fileIdForPath: (p) => {
        const f = findFile(p, s.path)
        if (f) f.referenced = true
        return f?.id ?? null
      },
    })
    if (doc.nodes.some((n) => n.type === 'unresolved'))
      issues.push({
        severity: 'warning',
        path: s.path,
        message:
          'Some file cards point at files that are not in the archive and were kept as unresolved cards',
      })
    canvases.push({ id: newId(), path: s.path, title: stemOf(s.path) || 'Canvas', doc })
  }

  // ── Attachments: identical bytes are stored once ───────────────────────────
  // Vaults often hold the same screenshot under two names (`Pasted image 1.png` pasted twice).
  // Keep one file, prefer one that is referenced, then the shortest path, and point every
  // page image and canvas card at it. Equal size and fingerprint are only a hint; the bytes
  // are compared before two files are merged, so a hash collision cannot lose a file.
  const dedupedFiles = dedupeFiles(files, ordered, canvases)
  if (dedupedFiles > 0)
    issues.push({
      severity: 'info',
      path: '',
      message: `${dedupedFiles} attachment(s) had the same content as another file and are stored once`,
    })

  const links = { ...stats }
  // Generated ids differ on every run, so the fingerprint is taken from the inputs: the
  // archive bytes, the policy and the existing page set. Same inputs, same plan.
  const fingerprint = fnv1a64(
    canonicalJson({
      policy,
      parent: opts.parentId ?? null,
      existing: [...existing].sort(),
      blocked: [...blocked].sort(),
      archive: bytesFingerprint(bytes),
      size: bytes.length,
    }),
  )
  return {
    pages: ordered,
    files,
    canvases,
    issues,
    skipped,
    links,
    dedupedFiles,
    fingerprint,
    totalBytes,
  }
}

/** One-line summary for the preview header. */
export function summarizePlan(plan: VaultPlan): {
  pages: number
  create: number
  overwrite: number
  skip: number
  files: number
  canvases: number
} {
  const real = plan.pages.filter((p) => !p.placeholder)
  return {
    pages: real.length,
    create: plan.pages.filter((p) => p.action === 'create').length,
    overwrite: plan.pages.filter((p) => p.action === 'overwrite').length,
    skip: plan.pages.filter((p) => p.action === 'skip').length,
    files: plan.files.length,
    canvases: plan.canvases.length,
  }
}

/** Every link in the planned pages that still has no target; shown in the preview. */
export function unresolvedLinks(plan: VaultPlan): { path: string; target: string }[] {
  const titles = new Set(plan.pages.map((p) => normalizePageTarget(p.title)))
  const out: { path: string; target: string }[] = []
  for (const p of plan.pages) {
    for (const l of findLinks(p.markdown)) {
      if (l.kind === 'wikilink' && l.target && !titles.has(normalizePageTarget(l.target)))
        out.push({ path: p.path, target: l.target })
    }
  }
  return out
}

/**
 * Merge files with identical bytes, in place. Returns how many were dropped. References in
 * page Markdown (`lh-file:<id>`) and in canvas file cards are moved to the kept file.
 */
function dedupeFiles(
  files: PlannedFile[],
  pages: { markdown: string }[],
  canvases: PlannedCanvas[],
): number {
  const groups = new Map<string, PlannedFile[]>()
  for (const f of files) {
    const key = `${f.bytes.length}:${bytesFingerprint(f.bytes)}`
    groups.set(key, [...(groups.get(key) ?? []), f])
  }
  const sameBytes = (a: Uint8Array, b: Uint8Array) => {
    if (a.length !== b.length) return false
    for (let i = 0; i < a.length; i += 1) if (a[i] !== b[i]) return false
    return true
  }
  const remap = new Map<string, string>()
  const dropped = new Set<PlannedFile>()
  for (const group of groups.values()) {
    if (group.length < 2) continue
    const ranked = [...group].sort(
      (x, y) => Number(y.referenced) - Number(x.referenced) || x.path.length - y.path.length,
    )
    const kept: PlannedFile[] = []
    for (const f of ranked) {
      const twin = kept.find((k) => sameBytes(k.bytes, f.bytes))
      if (!twin) {
        kept.push(f)
        continue
      }
      remap.set(f.id, twin.id)
      dropped.add(f)
      twin.referenced = twin.referenced || f.referenced
    }
  }
  if (dropped.size === 0) return 0
  for (const p of pages)
    p.markdown = p.markdown.replace(/lh-file:([^)\s"']+)/g, (m, id: string) =>
      remap.has(id) ? `lh-file:${remap.get(id)}` : m,
    )
  for (const c of canvases)
    c.doc = {
      ...c.doc,
      nodes: c.doc.nodes.map((n) =>
        n.type === 'file' && remap.has(n.fileId)
          ? { ...n, fileId: remap.get(n.fileId) as string }
          : n,
      ),
    }
  for (let i = files.length - 1; i >= 0; i -= 1)
    if (dropped.has(files[i] as PlannedFile)) files.splice(i, 1)
  return dropped.size
}
