/**
 * Folders and tag management for captures (spec 17.26, MSC-003 to MSC-005).
 *
 * A capture's tags are free text. This module is the one place that decides what a tag is
 * (`normalizeCaptureTag`), how a rename or a merge of tags rewrites every capture (`planCaptureTagRename`,
 * `planTagMerge`), and how folders nest (`buildFolderTree`, `planFolderMove`). Folders are a path
 * of slash-separated names kept on the capture (`course/unit/week`), so a folder is never a row
 * that can be orphaned: an empty folder simply does not exist (rule 3).
 *
 * Pure. The caller passes the current captures in and gets the exact writes back, so the same
 * plan drives the web page, the native app and the CLI, and a preview can show the effect before
 * anything changes.
 */

/** Longest single tag, in characters. */
export const MAX_TAG_CHARS = 40
/** Most tags on one capture. */
export const MAX_TAGS_PER_CAPTURE = 20
/** Deepest folder nesting. */
export const MAX_FOLDER_DEPTH = 5
/** Longest single folder name. */
export const MAX_FOLDER_NAME = 60

export type TagError = 'empty' | 'too-long' | 'has-separator'

/** Normalize a tag: trim, collapse spaces to one, drop a leading `#`, keep its case. */
export function normalizeCaptureTag(
  raw: string,
): { ok: true; tag: string } | { ok: false; error: TagError } {
  const tag = raw.trim().replace(/^#+/, '').replace(/\s+/g, ' ').trim()
  if (!tag) return { ok: false, error: 'empty' }
  if (tag.length > MAX_TAG_CHARS) return { ok: false, error: 'too-long' }
  if (/[,;]/.test(tag)) return { ok: false, error: 'has-separator' }
  return { ok: true, tag }
}

/** Case-insensitive key shared by Latin and Arabic text. */
export const tagKey = (tag: string): string => tag.normalize('NFKC').toLocaleLowerCase()

export interface TaggedCapture {
  id: number
  tags: string[]
  folder?: string | null
}

export interface TagWrite {
  id: number
  before: string[]
  after: string[]
}

/** Count of captures per tag key, with the most used spelling, sorted by count then name. */
export function tagCounts(captures: TaggedCapture[]): { tag: string; count: number }[] {
  const byKey = new Map<string, { spellings: Map<string, number>; count: number }>()
  for (const c of captures) {
    const seenHere = new Set<string>()
    for (const t of c.tags) {
      const k = tagKey(t)
      if (!k || seenHere.has(k)) continue
      seenHere.add(k)
      const e = byKey.get(k) ?? { spellings: new Map(), count: 0 }
      e.count += 1
      e.spellings.set(t, (e.spellings.get(t) ?? 0) + 1)
      byKey.set(k, e)
    }
  }
  return [...byKey.values()]
    .map((e) => ({
      tag: [...e.spellings.entries()].sort(
        (a, b) => b[1] - a[1] || a[0].localeCompare(b[0]),
      )[0]![0],
      count: e.count,
    }))
    .sort((a, b) => b.count - a.count || a.tag.localeCompare(b.tag))
}

function dedupeTags(tags: string[]): string[] {
  const seen = new Set<string>()
  const out: string[] = []
  for (const t of tags) {
    const k = tagKey(t)
    if (k && !seen.has(k)) {
      seen.add(k)
      out.push(t)
    }
  }
  return out
}

export type TagPlanError = TagError | 'same-tag' | 'not-found' | 'too-many-tags'

export interface TagPlan {
  writes: TagWrite[]
  /** Captures that would have gone over the per-capture tag cap; the plan refuses instead. */
  affected: number
}

/**
 * Rename `from` to `to` on every capture that has it. Renaming to an existing tag is a merge
 * (rule 4): the two collapse to one on each capture. Case-only renames are allowed.
 */
export function planCaptureTagRename(
  captures: TaggedCapture[],
  from: string,
  to: string,
): { ok: true; plan: TagPlan } | { ok: false; error: TagPlanError } {
  const target = normalizeCaptureTag(to)
  if (!target.ok) return target
  const fromKey = tagKey(from)
  if (fromKey === tagKey(target.tag) && from.trim() === target.tag)
    return { ok: false, error: 'same-tag' }
  const writes: TagWrite[] = []
  for (const c of captures) {
    if (!c.tags.some((t) => tagKey(t) === fromKey)) continue
    const after = dedupeTags(c.tags.map((t) => (tagKey(t) === fromKey ? target.tag : t)))
    if (after.length > MAX_TAGS_PER_CAPTURE) return { ok: false, error: 'too-many-tags' }
    writes.push({ id: c.id, before: [...c.tags], after })
  }
  if (writes.length === 0) return { ok: false, error: 'not-found' }
  return { ok: true, plan: { writes, affected: writes.length } }
}

/** Merge several tags into one target. Same rules as a rename, applied to a list of sources. */
export function planTagMerge(
  captures: TaggedCapture[],
  sources: string[],
  into: string,
): { ok: true; plan: TagPlan } | { ok: false; error: TagPlanError } {
  const target = normalizeCaptureTag(into)
  if (!target.ok) return target
  const sourceKeys = new Set(sources.map(tagKey))
  sourceKeys.delete('')
  if (sourceKeys.size === 0) return { ok: false, error: 'not-found' }
  const writes: TagWrite[] = []
  for (const c of captures) {
    if (!c.tags.some((t) => sourceKeys.has(tagKey(t)))) continue
    const after = dedupeTags(c.tags.map((t) => (sourceKeys.has(tagKey(t)) ? target.tag : t)))
    if (after.length > MAX_TAGS_PER_CAPTURE) return { ok: false, error: 'too-many-tags' }
    if (after.length === c.tags.length && after.every((t, i) => t === c.tags[i])) continue
    writes.push({ id: c.id, before: [...c.tags], after })
  }
  if (writes.length === 0) return { ok: false, error: 'not-found' }
  return { ok: true, plan: { writes, affected: writes.length } }
}

/** Remove a tag from every capture. Rule 5: the captures themselves are never touched. */
export function planTagRemove(captures: TaggedCapture[], tag: string): TagPlan {
  const key = tagKey(tag)
  const writes: TagWrite[] = []
  for (const c of captures) {
    if (!c.tags.some((t) => tagKey(t) === key)) continue
    writes.push({ id: c.id, before: [...c.tags], after: c.tags.filter((t) => tagKey(t) !== key) })
  }
  return { writes, affected: writes.length }
}

/** Revert a plan: the before-state of every write. */
export function undoTagPlan(plan: TagPlan): TagWrite[] {
  return plan.writes.map((w) => ({ id: w.id, before: w.after, after: w.before }))
}

export type FolderError = 'empty' | 'too-deep' | 'name-too-long' | 'bad-name'

/** Clean a folder path: split on `/`, trim each name, drop empties, refuse `.` and `..`. */
export function normalizeFolder(
  raw: string,
): { ok: true; path: string } | { ok: false; error: FolderError } {
  const names = raw
    .split('/')
    .map((n) => n.replace(/\s+/g, ' ').trim())
    .filter((n) => n.length > 0)
  if (names.length === 0) return { ok: false, error: 'empty' }
  if (names.length > MAX_FOLDER_DEPTH) return { ok: false, error: 'too-deep' }
  for (const n of names) {
    if (n === '.' || n === '..') return { ok: false, error: 'bad-name' }
    if (n.length > MAX_FOLDER_NAME) return { ok: false, error: 'name-too-long' }
  }
  return { ok: true, path: names.join('/') }
}

export interface FolderNode {
  name: string
  path: string
  /** Captures directly in this folder. */
  count: number
  /** Captures in this folder and everything under it. */
  total: number
  children: FolderNode[]
}

/** Build the folder tree. Folders exist only while a capture is in them or under them. */
export function buildFolderTree(captures: TaggedCapture[]): {
  root: FolderNode[]
  unfiled: number
} {
  const root: FolderNode = { name: '', path: '', count: 0, total: 0, children: [] }
  let unfiled = 0
  for (const c of captures) {
    const folder = c.folder ? normalizeFolder(c.folder) : null
    if (!folder || !folder.ok) {
      unfiled += 1
      continue
    }
    let node = root
    let path = ''
    for (const name of folder.path.split('/')) {
      path = path ? `${path}/${name}` : name
      let child = node.children.find((n) => n.name === name)
      if (!child) {
        child = { name, path, count: 0, total: 0, children: [] }
        node.children.push(child)
      }
      child.total += 1
      node = child
    }
    node.count += 1
  }
  const sort = (nodes: FolderNode[]) => {
    nodes.sort((a, b) => a.name.localeCompare(b.name))
    for (const n of nodes) sort(n.children)
  }
  sort(root.children)
  return { root: root.children, unfiled }
}

export interface FolderWrite {
  id: number
  before: string | null
  after: string | null
}

/**
 * Move a folder (and everything under it) to a new path, or merge it into an existing one. A folder
 * cannot move inside itself.
 */
export function planFolderMove(
  captures: TaggedCapture[],
  from: string,
  to: string,
):
  | { ok: true; writes: FolderWrite[] }
  | { ok: false; error: FolderError | 'into-itself' | 'not-found' } {
  const src = normalizeFolder(from)
  if (!src.ok) return src
  const dst = normalizeFolder(to)
  if (!dst.ok) return dst
  if (dst.path === src.path) return { ok: false, error: 'not-found' }
  if (dst.path.startsWith(`${src.path}/`)) return { ok: false, error: 'into-itself' }
  const writes: FolderWrite[] = []
  for (const c of captures) {
    const f = c.folder ? normalizeFolder(c.folder) : null
    if (!f || !f.ok) continue
    if (f.path !== src.path && !f.path.startsWith(`${src.path}/`)) continue
    const rest = f.path.slice(src.path.length)
    const next = normalizeFolder(`${dst.path}${rest}`)
    if (!next.ok) return next
    writes.push({ id: c.id, before: c.folder ?? null, after: next.path })
  }
  if (writes.length === 0) return { ok: false, error: 'not-found' }
  return { ok: true, writes }
}

/** Take captures out of a folder (and its subfolders) without deleting anything (rule 3). */
export function planFolderDissolve(captures: TaggedCapture[], folder: string): FolderWrite[] {
  const f = normalizeFolder(folder)
  if (!f.ok) return []
  const writes: FolderWrite[] = []
  for (const c of captures) {
    const cf = c.folder ? normalizeFolder(c.folder) : null
    if (cf?.ok && (cf.path === f.path || cf.path.startsWith(`${f.path}/`))) {
      writes.push({ id: c.id, before: c.folder ?? null, after: null })
    }
  }
  return writes
}
