/**
 * Human readable page ids (spec 05.34, KNW-480).
 *
 * A workspace picks one format once: a prefix of up to six letters and a number
 * (`ZK-0042`), or a twelve digit timestamp. These are the rules for that format:
 * what a prefix may be, how a number is written, and what a legal id looks like.
 * Allocation and storage live with the caller.
 */

/** Longest prefix a workspace may choose (KNW-480 rule 1). */
export const HUMAN_ID_PREFIX_MAX = 6

/** Digits a prefix id is padded to, so ids sort and read evenly. */
export const HUMAN_ID_PAD = 4

/** Digits in a timestamp id. */
export const HUMAN_ID_TIMESTAMP_DIGITS = 12

/** How a workspace writes its page ids. */
export type HumanIdFormat = { kind: 'prefix'; prefix: string } | { kind: 'timestamp' }

/** True when `prefix` is 1 to 6 ASCII letters: Latin only, as the spec says. */
export function isValidPrefix(prefix: string): boolean {
  return /^[A-Za-z]{1,6}$/.test(prefix)
}

/**
 * Write an id for `n` in the workspace's format. A prefix id pads to four
 * digits and grows past that rather than truncating, so the number is never
 * wrong. A timestamp format takes the number as the twelve digit value.
 */
export function formatHumanId(format: HumanIdFormat, n: number): string {
  if (!Number.isInteger(n) || n < 0) throw new RangeError('human id number must be a whole number')
  if (format.kind === 'timestamp') return String(n).padStart(HUMAN_ID_TIMESTAMP_DIGITS, '0')
  if (!isValidPrefix(format.prefix)) throw new RangeError(`invalid id prefix: ${format.prefix}`)
  return `${format.prefix.toUpperCase()}-${String(n).padStart(HUMAN_ID_PAD, '0')}`
}

export interface ParsedHumanId {
  kind: 'prefix' | 'timestamp'
  /** The prefix, upper cased, for a prefix id. */
  prefix?: string
  /** The number the id carries. */
  value: number
}

const PREFIX_ID_RE = /^([A-Za-z]{1,6})-(\d{1,9})$/
const TIMESTAMP_ID_RE = /^(\d{12})$/

/** Read a human id back into its parts, or null when it is not one. */
export function parseHumanId(id: string): ParsedHumanId | null {
  const prefix = PREFIX_ID_RE.exec(id)
  if (prefix) return { kind: 'prefix', prefix: prefix[1].toUpperCase(), value: Number(prefix[2]) }
  const stamp = TIMESTAMP_ID_RE.exec(id)
  if (stamp) return { kind: 'timestamp', value: Number(stamp[1]) }
  return null
}

/** True when `id` is a well formed human id in either format. */
export function isValidHumanId(id: string): boolean {
  return parseHumanId(id) !== null
}

const WIKI_LINK_RE = /^!?\[\[([^\]|#]+)(?:#[^\]|]+)?(?:\|[^\]]+)?\]\]$/

/**
 * The human id a wiki link points at, or null when the link is not a human id.
 * Handles `[[ZK-0042]]`, `[[ZK-0042|the plan]]`, `[[ZK-0042#part]]` and an embed,
 * so a typed id resolves the same way wherever it is written (KNW-480 rule 5).
 */
export function humanIdFromLink(link: string): string | null {
  const m = WIKI_LINK_RE.exec(link.trim())
  if (!m) return null
  const parsed = parseHumanId(m[1].trim())
  return parsed ? canonicalHumanId(parsed) : null
}

/** Write a parsed id back in its canonical form. */
function canonicalHumanId(parsed: ParsedHumanId): string {
  if (parsed.kind === 'timestamp') return formatHumanId({ kind: 'timestamp' }, parsed.value)
  return formatHumanId({ kind: 'prefix', prefix: parsed.prefix ?? '' }, parsed.value)
}

/**
 * The next number to hand out. It clears both the workspace counter and every
 * number already in use, so an id is never reused after a page is purged
 * (KNW-480 rule 6): a purged page leaves its number in the counter, and the
 * counter only moves forward.
 */
export function nextHumanIdValue(counter: number, idsInUse: Iterable<string> = []): number {
  let highest = Number.isFinite(counter) ? Math.floor(counter) : 0
  for (const id of idsInUse) {
    const parsed = parseHumanId(id)
    if (parsed && parsed.value > highest) highest = parsed.value
  }
  return highest + 1
}

/** `count` ids in a row, in the workspace's format, starting after `counter`. */
export function allocateHumanIds(
  format: HumanIdFormat,
  counter: number,
  count: number,
  idsInUse: Iterable<string> = [],
): { ids: string[]; nextCounter: number } {
  if (!Number.isInteger(count) || count < 0) throw new RangeError('count must be a whole number')
  const ids: string[] = []
  let value = nextHumanIdValue(counter, idsInUse)
  for (let i = 0; i < count; i++) {
    ids.push(formatHumanId(format, value))
    value++
  }
  return { ids, nextCounter: value - 1 }
}

/** Which format an existing id is written in, or null when it is not an id. */
export function formatOfId(id: string): 'prefix' | 'timestamp' | null {
  return parseHumanId(id)?.kind ?? null
}

export interface FormatChangePlan {
  /** The format the workspace will use from now on. */
  format: HumanIdFormat
  /** Existing ids, which keep the format they were written in (KNW-480 rule 2). */
  unchanged: string[]
  /** True when the workspace already holds ids in both formats. */
  mixed: boolean
}

/**
 * Plan a change of id format. The new format applies to ids written from now on;
 * existing ids are listed unchanged rather than renumbered, and a workspace that
 * already holds both kinds is reported as mixed instead of being rewritten.
 */
export function planFormatChange(
  next: HumanIdFormat,
  idsInUse: Iterable<string> = [],
): FormatChangePlan {
  if (next.kind === 'prefix' && !isValidPrefix(next.prefix)) {
    throw new RangeError(`invalid id prefix: ${next.prefix}`)
  }
  const unchanged = [...idsInUse]
  const kinds = new Set(
    unchanged.map(formatOfId).filter((k): k is 'prefix' | 'timestamp' => k !== null),
  )
  return { format: next, unchanged, mixed: kinds.size > 1 }
}

/**
 * The stored id that a typed id means, so a link written in a different case or
 * without padding still finds its page. Returns null when the workspace holds no
 * such id: an unknown id is not guessed at.
 */
export function resolveHumanId(typed: string, idsInUse: Iterable<string>): string | null {
  const parsed = parseHumanId(typed.trim())
  if (!parsed) return null
  const wanted = canonicalHumanId(parsed)
  for (const id of idsInUse) {
    if (canonicalHumanId(parseHumanId(id) ?? parsed) === wanted) return id
  }
  return null
}
