/**
 * What a published page shows a visitor (spec 04 PGS-291, PGS-292, PGS-293).
 *
 * One pure function turns the stored page into the only shape the public route may answer with.
 * Everything a visitor must never see is dropped here rather than filtered later:
 *
 * - comments, suggestions, history and backlinks are not part of the input at all;
 * - a block marked private is omitted with its whole subtree, and no placeholder stands in for it,
 *   so its presence is not visible (PGS-292 rules 2 and 3);
 * - a link to a page that is not published keeps only the words the author typed, so the target's
 *   title cannot leak (PGS-291 rule 5);
 * - a person is a display name and never an email or a profile link (rules 3 and 8);
 * - an internal address (the image store, a local path) never appears; a file is served through
 *   the public token path or not at all (rule 6).
 *
 * The caller supplies what may be published: the tokens of live pages, the visible properties, the
 * display names and the files this page may serve. Nothing here reads storage, so a rule cannot be
 * bypassed by forgetting a query.
 */
import { safeHref } from '../blocks/links'
import { hmacSha256, toHex, utf8 } from '../crypto-sync'
import { type Marks, type Run, type Runs } from '../blocks/text'
import { sortSiblings } from '../blocks/order'

/** A stored block, as much of it as the public render reads. */
export interface PublicBlockSource {
  id: string
  parentId: string | null
  type: string
  props: Record<string, unknown>
  text: Runs
  position: string
}

/** A run of visible words. Only marks a reader can use are kept. */
export interface PublicSpan {
  t: string
  b?: true
  i?: true
  u?: true
  s?: true
  code?: true
  sup?: true
  sub?: true
  lang?: string
  href?: string
}

export interface PublicBlock {
  id: string
  type: string
  props: Record<string, unknown>
  spans: PublicSpan[]
  children: PublicBlock[]
}

export interface PublicProperty {
  key: string
  label: string
  value: string
}

export interface PublicPageView {
  title: string
  icon: string | null
  coverUrl: string | null
  properties: PublicProperty[]
  blocks: PublicBlock[]
  /** How many blocks the publisher marked private, for the dialog count (PGS-292 rule 8). */
  privateBlockCount: number
  /** True when nothing visible is left, so the reader shows a notice instead of a blank page. */
  empty: boolean
}

export interface PublicRenderInput {
  token: string
  page: {
    id: string
    title: string
    icon: string | null
    cover: Record<string, unknown> | null
    properties: Record<string, unknown>
  }
  blocks: readonly PublicBlockSource[]
  /** Live pages of this workspace, by page id, with the token each one answers at. */
  publishedTokens: ReadonlyMap<string, string>
  visibleProperties?: readonly string[]
  propertyLabels?: Record<string, string>
  /** Display names by principal id. Never an email, by construction. */
  people?: ReadonlyMap<string, string>
  /** Files this page may serve, keyed by the file id a block names, valued by the public path. */
  publicFiles?: ReadonlyMap<string, string>
}

const KEPT_MARKS: readonly (keyof Marks)[] = ['b', 'i', 'u', 's', 'code', 'sup', 'sub', 'lang']

/** A block is private when it carries the mark in its props, the way `locked` rides in props. */
export function isPrivateBlock(block: Pick<PublicBlockSource, 'props'>): boolean {
  return block.props.private === true
}

/** Addresses that belong to this install: they must never reach a visitor. */
export function isInternalAddress(value: string): boolean {
  if (/^(file|blob|data):/i.test(value)) return true
  if (/^[a-zA-Z]:[\\/]/.test(value)) return true
  if (value.startsWith('\\\\')) return true
  return /^\/(api|files|storage|downloads|images)\//.test(value)
}

function mergeSpans(spans: PublicSpan[]): PublicSpan[] {
  const out: PublicSpan[] = []
  for (const span of spans) {
    if (span.t.length === 0) continue
    const last = out[out.length - 1]
    if (last && sameSpan(last, span)) last.t += span.t
    else out.push({ ...span })
  }
  return out
}

function sameSpan(a: PublicSpan, b: PublicSpan): boolean {
  const left = a as unknown as Record<string, unknown>
  const right = b as unknown as Record<string, unknown>
  return [...KEPT_MARKS, 'href'].every((key) => left[key] === right[key])
}

function inlineSpan(run: Run, publishedTokens: ReadonlyMap<string, string>): PublicSpan | null {
  const ref = run.ref
  if (!ref) return null
  switch (ref.kind) {
    case 'page': {
      // The words are what the author typed. The target's title is never read, so a link to an
      // unpublished page cannot name it.
      const words = ref.alias || ref.title || ''
      if (words.length === 0) return null
      const token = ref.pageId ? publishedTokens.get(ref.pageId) : undefined
      return token ? { t: words, href: `/p/${token}` } : { t: words }
    }
    case 'person':
      // A display name only: no address, no profile link, never an email (PGS-291 rules 3 and 8).
      return ref.name ? { t: ref.name } : null
    case 'date':
    case 'reminder':
      return { t: ref.iso }
    case 'equation':
      return { t: `$${ref.tex}$` }
    case 'emoji':
      return { t: ref.char }
    case 'block':
      // A block id says nothing to a reader and is not a public anchor.
      return null
    case 'footnote':
      // The footnote body is its own block; the marker carries an internal id, so it is dropped.
      return null
    default:
      return null
  }
}

function spansFromRuns(runs: Runs, publishedTokens: ReadonlyMap<string, string>): PublicSpan[] {
  const out: PublicSpan[] = []
  for (const run of runs) {
    if (run.ref) {
      const span = inlineSpan(run, publishedTokens)
      if (span) out.push(span)
      continue
    }
    const span: PublicSpan = { t: run.t }
    const marks = run.m
    if (marks?.b) span.b = true
    if (marks?.i) span.i = true
    if (marks?.u) span.u = true
    if (marks?.s) span.s = true
    if (marks?.code) span.code = true
    if (marks?.sup) span.sup = true
    if (marks?.sub) span.sub = true
    if (typeof marks?.lang === 'string') span.lang = marks.lang
    // A stored address is handed to a reader's browser only when it is a plain web address.
    const href = safeHref(run.m?.href)
    if (href) span.href = href
    out.push(span)
  }
  return mergeSpans(out)
}

/**
 * Props a visitor may see. Internal addresses are dropped, an image source becomes the public file
 * path when this page may serve it, and a database block keeps only its visible property labels:
 * its rows belong to the view filter the databases lane owns and are not read here.
 */
/** Keys a block keeps for the app alone: a principal, a revision, the file it points at. */
const PRIVATE_PROP_KEYS = new Set(['private', '_v', 'fileId', 'databaseId'])

/** How deep a block's own list may nest before the rest is left behind, and how long it may be. */
const PUBLIC_LIST_DEPTH = 2
const PUBLIC_LIST_MAX = 500

/**
 * One value from a block's own list - a table cell, a flashcard card, a step, a link row.
 *
 * A block's words live in `text`, but the kinds whose content is a list (table, flashcard, steps,
 * link list, checklist) keep it in `props`, and a visitor reads the same list the page shows. So a
 * list travels, one level of plain fields deep: words (never an address that belongs to this
 * install), numbers, flags and nested lists to `PUBLIC_LIST_DEPTH`. Anything else stays behind.
 */
function publicListItem(value: unknown, depth: number): unknown {
  if (typeof value === 'string') return isInternalAddress(value) ? undefined : value
  if (value === null || typeof value === 'number' || typeof value === 'boolean') return value
  if (depth >= PUBLIC_LIST_DEPTH) return undefined
  if (Array.isArray(value)) {
    const out: unknown[] = []
    for (const item of value.slice(0, PUBLIC_LIST_MAX)) {
      const kept = publicListItem(item, depth + 1)
      if (kept !== undefined) out.push(kept)
    }
    return out
  }
  if (typeof value === 'object') {
    const out: Record<string, unknown> = {}
    for (const [key, inner] of Object.entries(value as Record<string, unknown>)) {
      if (PRIVATE_PROP_KEYS.has(key)) continue
      const kept = publicListItem(inner, depth + 1)
      if (kept !== undefined) out[key] = kept
    }
    return out
  }
  return undefined
}

function publicProps(block: PublicBlockSource, input: PublicRenderInput): Record<string, unknown> {
  const out: Record<string, unknown> = {}
  const isDatabase = block.type.startsWith('database') || block.props.databaseId !== undefined
  for (const [key, value] of Object.entries(block.props)) {
    if (key === 'private' || key === '_v') continue
    if (key === 'src') {
      const fileId = typeof block.props.fileId === 'string' ? block.props.fileId : null
      const served = fileId ? input.publicFiles?.get(fileId) : undefined
      if (served) out.src = served
      continue
    }
    if (typeof value === 'string') {
      if (isInternalAddress(value)) continue
      out[key] = value
      continue
    }
    if (value === null || typeof value === 'number' || typeof value === 'boolean') out[key] = value
    if (Array.isArray(value)) {
      // A block whose content is a list keeps it here: a visitor reads the same rows the page does.
      const kept = publicListItem(value, 0)
      if (Array.isArray(kept) && kept.length > 0) out[key] = kept
    }
  }
  if (isDatabase) {
    delete out.databaseId
    out.rows = []
    out.visibleProperties = [...(input.visibleProperties ?? [])]
  }
  return out
}

function buildTree(
  blocks: readonly PublicBlockSource[],
  input: PublicRenderInput,
): { blocks: PublicBlock[]; privateCount: number } {
  const byParent = new Map<string | null, PublicBlockSource[]>()
  for (const block of blocks) {
    const list = byParent.get(block.parentId) ?? []
    list.push(block)
    byParent.set(block.parentId, list)
  }
  // The same order the editor and the printed sheet use (BLK-004.3): code-unit keys, then id.
  // `localeCompare` is not that order - it collates case-insensitively, so a key like `I` and one
  // like `a01` swap places between the canvas and the public link.
  for (const [parentId, list] of byParent) byParent.set(parentId, sortSiblings(list))

  let privateCount = 0
  const walk = (parentId: string | null): PublicBlock[] => {
    const out: PublicBlock[] = []
    for (const block of byParent.get(parentId) ?? []) {
      if (isPrivateBlock(block)) {
        // The block and every child of it are omitted, with no placeholder (PGS-292 rules 2 and 3).
        privateCount += 1
        continue
      }
      out.push({
        id: block.id,
        type: block.type,
        props: publicProps(block, input),
        spans: spansFromRuns(block.text, input.publishedTokens),
        children: walk(block.id),
      })
    }
    return out
  }
  const tree = walk(null)
  return { blocks: tree, privateCount }
}

function visiblePropertyList(input: PublicRenderInput): PublicProperty[] {
  const visible = input.visibleProperties ?? []
  const out: PublicProperty[] = []
  for (const key of visible) {
    const raw = input.page.properties[key]
    if (raw === undefined || raw === null) continue
    const label = input.propertyLabels?.[key] ?? key
    const value = propertyValue(raw, input.people)
    if (value === null) continue
    out.push({ key, label, value })
  }
  return out
}

/** A person property is a display name; anything else is its own text, never a JSON dump. */
function propertyValue(
  raw: unknown,
  people: ReadonlyMap<string, string> | undefined,
): string | null {
  if (typeof raw === 'string') {
    if (isInternalAddress(raw)) return null
    return people?.get(raw) ?? raw
  }
  if (typeof raw === 'number' || typeof raw === 'boolean') return String(raw)
  if (Array.isArray(raw)) {
    const parts: string[] = []
    for (const item of raw) {
      const one = propertyValue(item, people)
      if (one !== null) parts.push(one)
    }
    return parts.length > 0 ? parts.join(', ') : null
  }
  if (raw && typeof raw === 'object') {
    const record = raw as Record<string, unknown>
    // A person value names a principal; only the display name may leave.
    const principal = typeof record.principalId === 'string' ? record.principalId : null
    if (principal) return people?.get(principal) ?? null
    if (typeof record.name === 'string') return record.name
    if (typeof record.text === 'string') return record.text
    return null
  }
  return null
}

/** The one function the public route uses. */
export function buildPublicView(input: PublicRenderInput): PublicPageView {
  const { blocks, privateCount } = buildTree(input.blocks, input)
  const coverUrl =
    typeof input.page.cover?.url === 'string' && !isInternalAddress(input.page.cover.url)
      ? input.page.cover.url
      : null
  return {
    title: input.page.title,
    icon: input.page.icon,
    coverUrl,
    properties: visiblePropertyList(input),
    blocks,
    privateBlockCount: privateCount,
    empty: blocks.length === 0,
  }
}

/** All visible words of a view, in reading order. Used for the preview text and nothing else. */
export function publicViewText(view: PublicPageView): string {
  const parts: string[] = [view.title]
  for (const property of view.properties) parts.push(`${property.label} ${property.value}`)
  const walk = (blocks: readonly PublicBlock[]) => {
    for (const block of blocks) {
      const text = block.spans.map((span) => span.t).join('')
      if (text.length > 0) parts.push(text)
      walk(block.children)
    }
  }
  walk(view.blocks)
  return parts.join('\n').trim()
}

// ─── The pages that answer, including children published with a parent ─────

export interface PublicTokenInput {
  /** Every live page of the workspace, by id, with its publish row's settings. */
  published: readonly {
    pageId: string
    /** The address, known only in the moment it is created; a stored row has only its hash. */
    token: string | null
    includeChildren: boolean
    parentPublication: string | null
  }[]
  /** Every page of the workspace, by id, with its parent. */
  pages: readonly { id: string; parentId: string | null }[]
}

/**
 * The token map the render uses. A page answers when it has its own live publish row; a child page
 * answers when an ancestor was published with "children publish too". A page published under a
 * parent that is no longer live does not answer either, so a takedown takes the branch down.
 */
export function resolvePublicTokens(input: PublicTokenInput): Map<string, string> {
  const own = new Map<
    string,
    { token: string; includeChildren: boolean; parentPublication: string | null }
  >()
  // A row read back from storage has no address, so it cannot be linked to. Only a row created in
  // this request carries one, and that is the row whose address the publisher was just shown.
  for (const row of input.published)
    if (row.token) own.set(row.pageId, { ...row, token: row.token })
  const children = new Map<string | null, string[]>()
  for (const page of input.pages) {
    const list = children.get(page.parentId) ?? []
    list.push(page.id)
    children.set(page.parentId, list)
  }
  const out = new Map<string, string>()
  for (const [pageId, row] of own) out.set(pageId, row.token)
  const walk = (parentId: string) => {
    for (const childId of children.get(parentId) ?? []) {
      const row = own.get(childId)
      if (row) {
        out.set(childId, row.token)
        walk(childId)
        continue
      }
      const parent = own.get(parentId)
      if (!parent?.includeChildren) continue
      // A child with no row of its own has no address, so it is not linkable. Its own children are
      // still walked: a published grandchild stays reachable through its own token.
      walk(childId)
    }
  }
  for (const [pageId, row] of own) if (row.parentPublication === null) walk(pageId)
  return out
}

// ─── Reports (PGS-294 rule 8) ──────────────────────────────────────────────

export const REPORT_REASONS = ['spam', 'abuse', 'private', 'wrong', 'other'] as const
export type ReportReason = (typeof REPORT_REASONS)[number]

/** Three reports per hour from one address, then the form answers "try later". */
export const REPORTS_PER_HOUR = 3
export const REPORT_WINDOW_MS = 60 * 60 * 1000

/**
 * A stable, non-reversible key for a reporting address: HMAC-SHA-256 under the install's own secret,
 * truncated to 128 bits, as hex. The rate limit needs to recognise the same visitor; the install
 * never needs to know who they were, so no address is stored. A truncated key with a secret behind
 * it cannot be brute forced back to an address the way a bare 32 bit checksum could.
 */
export function reporterKey(secret: string, address: string): string {
  return toHex(hmacSha256(utf8(secret), utf8(`lh-public-report:${address}`))).slice(0, 32)
}
