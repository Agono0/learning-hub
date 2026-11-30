/**
 * Tags and nested tags for notes (Obsidian style `#a/b/c`).
 *
 * A tag lives in two places: inline in the note text (`#project/alpha`) and in
 * the `tags` property of the page. Both feed one index, so a tag pane and a tag
 * search see the same set. Everything here is pure: text in, tags out. Nothing
 * reads a clock, a database or a locale, so every rule is unit-testable and the
 * same rules run on the server (index rebuild) and in the browser (live pane).
 *
 * Rules, in one place:
 * - A tag starts with `#` that is at the start of a line or follows a character
 *   that cannot be part of a word (space, bracket, quote, punctuation).
 * - After the `#` come letters, digits, marks, `_`, `-` and `/` in any script,
 *   so Arabic tags work. The tag needs at least one character that is not a
 *   digit, which keeps `#1` and `#2024` (issue numbers) from becoming tags.
 * - `/` makes the tag nested. Empty parts (`#a//b`, `#a/`) end the tag at the
 *   last good part, so `#a/` reads as the tag `a`.
 * - Tags are never read inside fenced code, inline code, HTML comments, link
 *   targets, bare URLs, or heading markers (`# Title`).
 * - Matching ignores case and Unicode composition. The first spelling seen is
 *   kept for display.
 */

/** Longest tag (all parts and slashes) we keep. Longer ones are ignored. */
export const MAX_TAG_LENGTH = 100
/** Deepest nesting we keep (`a/b/c/d/e/f` is six levels). */
export const MAX_TAG_DEPTH = 6
/** The most tags one note can contribute to the index. */
export const MAX_TAGS_PER_NOTE = 200

const TAG_CHAR = /[\p{L}\p{N}\p{M}_\-/]/u
const WORD_CHAR = /[\p{L}\p{N}\p{M}_]/u

/** Where a tag was found. */
export type TagSource = 'inline' | 'property'

/** One tag as found in one note. */
export interface FoundTag {
  /** Normalized key used for matching, without the leading `#`. */
  key: string
  /** The spelling as written, without the leading `#`. */
  label: string
  source: TagSource
  /** Offset of the `#` in the text for inline tags, -1 for property tags. */
  index: number
}

/** The matching form of a tag: no `#`, NFC, lower case, no stray slashes. */
export function normalizeTag(raw: string): string {
  return raw
    .normalize('NFC')
    .trim()
    .replace(/^#+/, '')
    .split('/')
    .map((p) => p.trim())
    .filter((p) => p.length > 0)
    .join('/')
    .toLocaleLowerCase('en')
}

/** True when a normalized tag is allowed: length, depth, characters, not all digits. */
export function isValidTag(raw: string): boolean {
  const key = normalizeTag(raw)
  if (key.length === 0 || key.length > MAX_TAG_LENGTH) return false
  const parts = key.split('/')
  if (parts.length > MAX_TAG_DEPTH) return false
  for (const part of parts) {
    if (part.length === 0) return false
    for (const ch of part) if (!TAG_CHAR.test(ch) || ch === '/') return false
  }
  return /[^\p{N}/]/u.test(key)
}

/** The parent chain of a tag: `a/b/c` gives `a`, `a/b`. */
export function tagAncestors(key: string): string[] {
  const parts = normalizeTag(key).split('/')
  const out: string[] = []
  for (let i = 1; i < parts.length; i++) out.push(parts.slice(0, i).join('/'))
  return out
}

/** The last part of a tag: `a/b/c` gives `c`. */
export function tagLeaf(key: string): string {
  const parts = normalizeTag(key).split('/')
  return parts[parts.length - 1] ?? ''
}

/** The parent of a tag, or null for a top level tag. */
export function tagParent(key: string): string | null {
  const a = tagAncestors(key)
  return a.length ? a[a.length - 1] : null
}

/**
 * True when `key` is `parent` itself or sits below it. Searching `#project`
 * therefore also finds `#project/alpha`, as people expect from nested tags.
 * Plain prefix text is not enough: `#projects` is not below `#project`.
 */
export function isTagWithin(key: string, parent: string): boolean {
  const k = normalizeTag(key)
  const p = normalizeTag(parent)
  if (p.length === 0) return false
  return k === p || k.startsWith(p + '/')
}

/**
 * Blanks out the parts of the text where a `#` must not start a tag, keeping
 * every offset the same (each hidden character becomes a space, newlines stay).
 */
export function maskNonTagText(text: string): string {
  // Work on UTF-16 code units so regex offsets line up with the original text.
  const src = text
  const units = src.split('')
  const hideUnits = (from: number, to: number) => {
    for (let i = from; i < to && i < units.length; i++) if (units[i] !== '\n') units[i] = ' '
  }
  // Fenced code blocks (``` or ~~~), including an unclosed one to the end.
  const fence =
    /(^|\n)[ \t]{0,3}(`{3,}|~{3,})[^\n]*\n[\s\S]*?(?:\n[ \t]{0,3}\2[`~]*[ \t]*(?=\n|$)|$)/g
  for (const m of src.matchAll(fence)) {
    const start = (m.index ?? 0) + (m[1] ? m[1].length : 0)
    hideUnits(start, (m.index ?? 0) + m[0].length)
  }
  // HTML comments.
  for (const m of src.matchAll(/<!--[\s\S]*?(?:-->|$)/g))
    hideUnits(m.index ?? 0, (m.index ?? 0) + m[0].length)
  // Inline code, with matching backtick runs.
  for (const m of src.matchAll(/(`+)[^`][\s\S]*?\1(?!`)/g))
    hideUnits(m.index ?? 0, (m.index ?? 0) + m[0].length)
  // Wikilinks and embeds: [[#Heading]], [[#^id]], ![[Page#Heading]] are links, not tags.
  for (const m of src.matchAll(/!?\[\[[^\]\n]*\]\]/g))
    hideUnits(m.index ?? 0, (m.index ?? 0) + m[0].length)
  // Markdown link and image targets: ](target)
  for (const m of src.matchAll(/\]\([^)\n]*\)/g))
    hideUnits(m.index ?? 0, (m.index ?? 0) + m[0].length)
  // Bare URLs and autolinks.
  for (const m of src.matchAll(/(?:https?:\/\/|www\.)[^\s<>)\]]+/g))
    hideUnits(m.index ?? 0, (m.index ?? 0) + m[0].length)
  return units.join('')
}

/** Reads inline tags from note text, in order of appearance, one entry per use. */
export function extractInlineTags(text: string): FoundTag[] {
  if (typeof text !== 'string' || text.length === 0) return []
  const masked = maskNonTagText(text)
  const found: FoundTag[] = []
  let i = 0
  while (i < masked.length) {
    const at = masked.indexOf('#', i)
    if (at === -1) break
    i = at + 1
    // Must start the line or follow a non-word character.
    if (at > 0) {
      const prev = [...masked.slice(Math.max(0, at - 2), at)].pop() as string
      if (WORD_CHAR.test(prev) || prev === '#' || prev === '/' || prev === '&') continue
    }
    // Heading marker: `#` run followed by a space at line start.
    const lineStart = masked.lastIndexOf('\n', at - 1) + 1
    if (/^[ \t]{0,3}#{1,6}$/.test(masked.slice(lineStart, at + 1))) {
      const next = masked[at + 1]
      if (next === undefined || next === ' ' || next === '\t' || next === '\n') continue
    }
    // Read the tag body.
    let end = at + 1
    while (end < masked.length) {
      const ch = [...masked.slice(end, end + 2)][0]
      if (!TAG_CHAR.test(ch)) break
      end += ch.length
    }
    let body = masked.slice(at + 1, end)
    // Trim trailing slashes and dashes, and cut at an empty nested part.
    body = body.replace(/[/-]+$/, '')
    const emptyAt = body.indexOf('//')
    if (emptyAt !== -1) body = body.slice(0, emptyAt)
    if (body.startsWith('/')) continue
    if (!isValidTag(body)) continue
    const original = text.slice(at + 1, at + 1 + body.length)
    found.push({
      key: normalizeTag(body),
      label: original.normalize('NFC'),
      source: 'inline',
      index: at,
    })
    i = at + 1 + body.length
    if (found.length >= MAX_TAGS_PER_NOTE * 4) break
  }
  return found
}

/**
 * Reads the `tags` property of a page. It may be a list, or one string with
 * tags separated by commas or spaces. Each entry may start with `#`.
 */
export function tagsFromProperty(value: unknown): FoundTag[] {
  let items: string[] = []
  if (Array.isArray(value)) items = value.filter((v): v is string => typeof v === 'string')
  else if (typeof value === 'string') items = value.split(/[\s,]+/)
  const out: FoundTag[] = []
  for (const raw of items) {
    const cleaned = raw.trim().replace(/^#+/, '')
    if (!cleaned || !isValidTag(cleaned)) continue
    out.push({
      key: normalizeTag(cleaned),
      label: cleaned.normalize('NFC'),
      source: 'property',
      index: -1,
    })
  }
  return out
}

/** One distinct tag of a note with how often it appears. */
export interface NoteTag {
  key: string
  label: string
  /** Uses inline plus one for the property when present. */
  count: number
  inline: boolean
  property: boolean
}

/**
 * All distinct tags of one note, from text and from the `tags` property.
 * Keeps the first spelling, caps the total, and sorts by key so the result is
 * stable. The ancestors of a nested tag are not added here (see {@link buildTagTree}).
 */
export function noteTags(input: { text: string; properties?: Record<string, unknown> }): NoteTag[] {
  const all = [...extractInlineTags(input.text), ...tagsFromProperty(input.properties?.tags)]
  const byKey = new Map<string, NoteTag>()
  for (const f of all) {
    const cur = byKey.get(f.key)
    if (cur) {
      cur.count += 1
      if (f.source === 'inline') cur.inline = true
      else cur.property = true
    } else {
      byKey.set(f.key, {
        key: f.key,
        label: f.label,
        count: 1,
        inline: f.source === 'inline',
        property: f.source === 'property',
      })
    }
  }
  return [...byKey.values()].sort((a, b) => a.key.localeCompare(b.key)).slice(0, MAX_TAGS_PER_NOTE)
}

/** A row of the tag index: one tag on one page. */
export interface TagIndexRow {
  pageId: string
  key: string
  label: string
  count: number
}

/** A node of the tag tree shown in the tag pane. */
export interface TagNode {
  /** Full normalized key, such as `project/alpha`. */
  key: string
  /** The last part as it should be shown, such as `alpha`. */
  name: string
  /** Pages that carry exactly this tag. */
  own: number
  /** Pages that carry this tag or any tag below it, counted once each. */
  total: number
  children: TagNode[]
}

/**
 * Builds the tag tree from index rows. A parent that nobody wrote (only
 * `#a/b` exists) still appears, with `own` 0, so the tree is always connected.
 * `total` counts distinct pages under the node, so a page tagged both `#a` and
 * `#a/b` counts once for `a`. Children sort by total (most used first), then
 * by name, which keeps the pane steady between refreshes.
 */
export function buildTagTree(rows: readonly TagIndexRow[]): TagNode[] {
  const pagesByKey = new Map<string, Set<string>>()
  const labelByKey = new Map<string, string>()
  const add = (key: string, pageId: string) => {
    let s = pagesByKey.get(key)
    if (!s) pagesByKey.set(key, (s = new Set()))
    s.add(pageId)
  }
  const ownByKey = new Map<string, Set<string>>()
  for (const r of rows) {
    const key = normalizeTag(r.key)
    if (!key) continue
    let o = ownByKey.get(key)
    if (!o) ownByKey.set(key, (o = new Set()))
    o.add(r.pageId)
    if (!labelByKey.has(key)) labelByKey.set(key, r.label)
    add(key, r.pageId)
    for (const a of tagAncestors(key)) add(a, r.pageId)
  }
  const nodes = new Map<string, TagNode>()
  const nameOf = (key: string) => {
    const label = labelByKey.get(key)
    const leaf = tagLeaf(key)
    if (!label) return leaf
    const parts = label.split('/')
    return parts[parts.length - 1] || leaf
  }
  for (const key of pagesByKey.keys()) {
    nodes.set(key, {
      key,
      name: nameOf(key),
      own: ownByKey.get(key)?.size ?? 0,
      total: pagesByKey.get(key)!.size,
      children: [],
    })
  }
  const roots: TagNode[] = []
  for (const node of nodes.values()) {
    const parent = tagParent(node.key)
    if (parent && nodes.has(parent)) nodes.get(parent)!.children.push(node)
    else roots.push(node)
  }
  const sort = (list: TagNode[]) => {
    list.sort((a, b) => b.total - a.total || a.name.localeCompare(b.name))
    for (const n of list) sort(n.children)
  }
  sort(roots)
  return roots
}

/** Flattens a tag tree depth first, with the depth of each node, for list rendering. */
export function flattenTagTree(
  tree: readonly TagNode[],
  expanded: ReadonlySet<string>,
): { node: TagNode; depth: number; expanded: boolean }[] {
  const out: { node: TagNode; depth: number; expanded: boolean }[] = []
  const walk = (list: readonly TagNode[], depth: number) => {
    for (const node of list) {
      const open = expanded.has(node.key)
      out.push({ node, depth, expanded: open })
      if (open) walk(node.children, depth + 1)
    }
  }
  walk(tree, 0)
  return out
}

/** The keys that must be expanded for `key` to be visible in the tree. */
export function expandedPathFor(key: string): string[] {
  return tagAncestors(key)
}

/** Pages matching a tag, optionally including everything below it. */
export function pagesWithTag(
  rows: readonly TagIndexRow[],
  tag: string,
  opts: { includeNested?: boolean } = {},
): string[] {
  const include = opts.includeNested ?? true
  const want = normalizeTag(tag)
  const out = new Set<string>()
  for (const r of rows) {
    const key = normalizeTag(r.key)
    if (include ? isTagWithin(key, want) : key === want) out.add(r.pageId)
  }
  return [...out]
}

/** A suggestion for the tag field: known tags that start with what was typed. */
export function suggestTags(known: readonly string[], typed: string, limit = 8): string[] {
  const q = normalizeTag(typed)
  const pool = [...new Set(known.map(normalizeTag))].filter((k) => k.length > 0)
  const scored = pool
    .map((k) => {
      if (q === '') return { k, rank: 2 }
      if (k === q) return { k, rank: 0 }
      if (k.startsWith(q)) return { k, rank: 1 }
      if (k.split('/').some((p) => p.startsWith(q))) return { k, rank: 2 }
      return null
    })
    .filter((x): x is { k: string; rank: number } => x !== null)
  scored.sort((a, b) => a.rank - b.rank || a.k.length - b.k.length || a.k.localeCompare(b.k))
  return scored.slice(0, limit).map((s) => s.k)
}

/**
 * Renames or moves a tag in text: `#a/b` becomes `#c/b` when renaming `a` to
 * `c`, nested tags follow their parent. Code, links and headings stay as they
 * are because only real tag positions (see {@link extractInlineTags}) change.
 * Returns the new text and how many tags changed.
 */
export function renameTagInText(
  text: string,
  from: string,
  to: string,
): { text: string; changed: number } {
  const f = normalizeTag(from)
  const t = to.replace(/^#+/, '').trim()
  if (!f || !isValidTag(t)) return { text, changed: 0 }
  const hits = extractInlineTags(text).filter((x) => isTagWithin(x.key, f))
  let out = text
  let changed = 0
  // Replace from the end so earlier offsets stay valid.
  for (const h of [...hits].reverse()) {
    const labelLen = h.label.length
    const rest = h.label.split('/').slice(f.split('/').length).join('/')
    const next = rest ? `${t}/${rest}` : t
    out = out.slice(0, h.index + 1) + next + out.slice(h.index + 1 + labelLen)
    changed += 1
  }
  return { text: out, changed }
}

/**
 * Renames a tag, and every tag below it, inside the `tags` property of a page. A list stays a
 * list and a comma or space separated string stays a string. An entry keeps a leading `#` when
 * it had one. Two entries that end up the same tag (a rename onto a tag the page already has, a
 * merge) collapse into one. Returns the new value and how many entries changed; the value is the
 * input itself when nothing changed.
 */
export function renameTagInProperty(
  value: unknown,
  from: string,
  to: string,
): { value: unknown; changed: number } {
  const f = normalizeTag(from)
  const t = to.replace(/^#+/, '').trim()
  if (!f || !isValidTag(t)) return { value, changed: 0 }
  const isList = Array.isArray(value)
  if (!isList && typeof value !== 'string') return { value, changed: 0 }
  const items: string[] = isList
    ? (value as unknown[]).filter((v): v is string => typeof v === 'string')
    : (value as string).split(/[\s,]+/).filter(Boolean)
  let changed = 0
  const renamed = items.map((raw) => {
    const hash = raw.trim().startsWith('#') ? '#' : ''
    const cleaned = raw.trim().replace(/^#+/, '')
    if (!cleaned || !isValidTag(cleaned) || !isTagWithin(normalizeTag(cleaned), f)) return raw
    const rest = cleaned.split('/').slice(f.split('/').length).join('/')
    changed += 1
    return hash + (rest ? `${t}/${rest}` : t)
  })
  if (changed === 0) return { value, changed: 0 }
  const seen = new Set<string>()
  const unique = renamed.filter((raw) => {
    const key = normalizeTag(raw.replace(/^#+/, '')) || raw
    if (seen.has(key)) return false
    seen.add(key)
    return true
  })
  return { value: isList ? unique : unique.join(', '), changed }
}
