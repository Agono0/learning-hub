/**
 * Tag name rules for the tag manager (spec PGS-361).
 *
 * AS-BUILT note: `note-system/tags.ts` already parses inline tags and keeps a
 * 100 character, six level cap with NFC and lower case matching. This module is
 * the stricter manager side. The manager limit of 60 characters is a labeled
 * proposal from the spec, so it is a constant here and not a second parser.
 * Pure: text in, verdict out. No clock, locale or storage.
 */

/** Longest tag name the manager accepts (proposal, PGS-361 rule 1). */
export const TAG_NAME_MAX = 60

export type TagNameProblem =
  'empty' | 'too-long' | 'digits-only' | 'edge-slash' | 'double-slash' | 'bad-char'

export type TagNameVerdict =
  { ok: true; name: string; key: string } | { ok: false; problem: TagNameProblem; detail?: string }

const ARABIC_MARKS = /[\u0610-\u061A\u064B-\u065F\u0670\u06D6-\u06ED]/g
const TATWEEL = /\u0640/g
const ALLOWED = /^[\p{L}\p{N}\p{M}\p{Extended_Pictographic}\u200D\uFE0F_\-/]$/u

/** Count user visible characters (code points, so an emoji is one). */
export function tagNameLength(name: string): number {
  return Array.from(name).length
}

/**
 * The comparison form: NFKC, case folded, Arabic diacritics and tatweel removed
 * (PGS-361 rule 3). Two names with one key cannot both exist.
 */
export function tagNameKey(name: string): string {
  return name
    .normalize('NFKC')
    .replace(ARABIC_MARKS, '')
    .replace(TATWEEL, '')
    .toLocaleLowerCase('en')
}

/**
 * Manager side typing: spaces become hyphens (rule 2). The editor ends the tag
 * at a space instead, which is the parser's job.
 */
export function spacesToHyphens(raw: string): string {
  return raw.trim().replace(/\s+/g, '-')
}

/** Validate a typed name and return the stored name plus its key, or the first rule that fails. */
export function validateTagName(raw: string): TagNameVerdict {
  const name = spacesToHyphens(raw.replace(/^#+/, ''))
  if (name.length === 0) return { ok: false, problem: 'empty' }
  if (tagNameLength(name) > TAG_NAME_MAX) return { ok: false, problem: 'too-long' }
  for (const ch of name) {
    if (!ALLOWED.test(ch)) return { ok: false, problem: 'bad-char', detail: ch }
  }
  if (name.startsWith('/') || name.endsWith('/')) return { ok: false, problem: 'edge-slash' }
  if (name.includes('//')) return { ok: false, problem: 'double-slash' }
  if (/^[\p{N}/]+$/u.test(name)) return { ok: false, problem: 'digits-only' }
  return { ok: true, name, key: tagNameKey(name) }
}

/** Existing tag whose key equals the key of `name`, so an add reuses it (rule 4). */
export function findExistingTag(name: string, existing: readonly string[]): string | null {
  const key = tagNameKey(name)
  for (const e of existing) if (tagNameKey(e) === key) return e
  return null
}

export type AddTagResult =
  | { kind: 'created'; name: string }
  | { kind: 'reused'; name: string }
  | { kind: 'refused'; problem: TagNameProblem; detail?: string }

/** Add a tag: refuse a bad name, reuse an equal key, else create (PGS-361 rules 4 and 8). */
export function addTagName(raw: string, existing: readonly string[]): AddTagResult {
  const v = validateTagName(raw)
  if (!v.ok) return { kind: 'refused', problem: v.problem, detail: v.detail }
  const hit = findExistingTag(v.name, existing)
  return hit ? { kind: 'reused', name: hit } : { kind: 'created', name: v.name }
}

/** Rename check: a rename whose key matches another tag is a merge offer, not an error. */
export function planTagRename(
  from: string,
  to: string,
  existing: readonly string[],
):
  | { kind: 'rename'; name: string }
  | { kind: 'merge'; into: string }
  | { kind: 'refused'; problem: TagNameProblem } {
  const v = validateTagName(to)
  if (!v.ok) return { kind: 'refused', problem: v.problem }
  const fromKey = tagNameKey(from)
  const other = existing.find((e) => tagNameKey(e) === v.key && tagNameKey(e) !== fromKey)
  return other ? { kind: 'merge', into: other } : { kind: 'rename', name: v.name }
}
