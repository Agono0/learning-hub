/**
 * Unlinked mention scan (spec 05 KNW-310). Pure: callers pass pages, aliases and live blocks.
 *
 * A match is a whole word or phrase equal, after folding, to the title or an alias of another page.
 * Folding is the same as for link targets (NFKC, Arabic marks and tatweel dropped, alef variants
 * joined, case folded), applied per character so every match maps back to an offset in the text as
 * written. Rules from KNW-310:
 *   2. a name shorter than 3 characters is never matched;
 *   3. text in links, code and code blocks is skipped;
 *   4. a page is never matched against its own names;
 *   5. at most 3 matches per source page per target, with a count of the rest;
 *   6. a name shared by two pages lists both candidates for each match;
 *   ignored matches (KNW-311 rules 4 and 5) are dropped and counted.
 */
import type { Block } from '../blocks/tree'

export const MIN_MENTION_NAME = 3
export const MAX_MENTIONS_PER_TARGET = 3

export interface ScanPage {
  id: string
  title: string
  aliases: readonly string[]
  deletedAt?: number | null
}

export interface MentionIgnore {
  sourcePageId: string
  targetPageId: string
  /** `target` hides every match of the target on the source page, `match` hides one text. */
  scope: 'match' | 'target'
  /** Folded match text for scope `match`, empty for scope `target`. */
  matchText: string
}

export interface MentionCandidate {
  pageId: string
  title: string
}

export interface MentionFinding {
  sourcePageId: string
  blockId: string
  /** Offset in the block's plain text, where plain text has one char per run char. */
  index: number
  /** The text as written. */
  match: string
  /** One candidate, or every page that answers to the name (rule 6). */
  candidates: MentionCandidate[]
}

export interface ScanResult {
  findings: MentionFinding[]
  /** Matches left out per `sourcePageId:targetPageId` after the per-target cap (rule 5). */
  more: Record<string, number>
  ignored: number
}

const MARKS = /[\u0610-\u061a\u064b-\u065f\u0670\u06d6-\u06ed\u0640]/
const ALEF = /[أإآٱ]/
const WORD = /[\p{L}\p{N}_\p{M}]/u

/** Fold one character; may return '' (a dropped mark) or several characters. */
function foldChar(ch: string): string {
  if (MARKS.test(ch)) return ''
  if (ALEF.test(ch)) return 'ا'
  return ch.normalize('NFKC').toLocaleLowerCase('en')
}

/** Folded text plus, for each folded char, the offset of its source char. */
export function foldWithMap(text: string): { folded: string; map: number[] } {
  let folded = ''
  const map: number[] = []
  let i = 0
  for (const ch of text) {
    const f = foldChar(ch)
    for (let k = 0; k < f.length; k++) map.push(i)
    folded += f
    i += ch.length
  }
  return { folded, map }
}

export function foldName(name: string): string {
  return foldWithMap(name).folded.replace(/\s+/g, ' ').trim()
}

function maskedText(block: Block): string {
  let text = ''
  for (const run of block.text) {
    if (run.ref || run.m?.code || run.m?.href) text += ' '.repeat(Math.max(run.t.length, 1))
    else text += run.t
  }
  return text
}

const SKIP_TYPES = new Set(['code', 'equation', 'embed', 'divider'])

export function scanUnlinkedMentions(
  pages: readonly ScanPage[],
  blocks: readonly Block[],
  ignores: readonly MentionIgnore[] = [],
): ScanResult {
  const live = pages.filter((p) => p.deletedAt === undefined || p.deletedAt === null)
  // folded name -> pages answering to it
  const names = new Map<string, MentionCandidate[]>()
  for (const page of live) {
    const seen = new Set<string>()
    for (const raw of [page.title, ...page.aliases]) {
      const key = foldName(raw)
      if (key.length < MIN_MENTION_NAME || seen.has(key)) continue
      seen.add(key)
      let list = names.get(key)
      if (!list) names.set(key, (list = []))
      list.push({ pageId: page.id, title: page.title })
    }
  }
  const ordered = [...names.keys()].sort((a, b) => b.length - a.length || a.localeCompare(b))
  const ignoreTarget = new Set(
    ignores.filter((i) => i.scope === 'target').map((i) => `${i.sourcePageId}:${i.targetPageId}`),
  )
  const ignoreMatch = new Set(
    ignores
      .filter((i) => i.scope === 'match')
      .map((i) => `${i.sourcePageId}:${i.targetPageId}:${foldName(i.matchText)}`),
  )
  const findings: MentionFinding[] = []
  const counts = new Map<string, number>()
  const more: Record<string, number> = {}
  let ignored = 0
  const sorted = [...blocks].sort(
    (a, b) =>
      a.pageId.localeCompare(b.pageId) ||
      a.position.localeCompare(b.position) ||
      a.id.localeCompare(b.id),
  )
  for (const block of sorted) {
    if (block.deletedAt !== null || SKIP_TYPES.has(block.type)) continue
    const text = maskedText(block)
    if (!text.trim()) continue
    const { folded, map } = foldWithMap(text)
    const taken: [number, number][] = []
    for (const key of ordered) {
      let from = 0
      for (;;) {
        const at = folded.indexOf(key, from)
        if (at < 0) break
        from = at + key.length
        const start = map[at]!
        const endFold = at + key.length
        const end = endFold < map.length ? map[endFold]! : text.length
        if (start > 0 && WORD.test(text[start - 1]!)) continue
        if (end < text.length && WORD.test(text[end]!)) continue
        if (taken.some(([a, b]) => start < b && end > a)) continue
        const candidates = (names.get(key) ?? []).filter((c) => c.pageId !== block.pageId)
        if (candidates.length === 0) continue
        taken.push([start, end])
        const visible = candidates.filter((c) => {
          if (ignoreTarget.has(`${block.pageId}:${c.pageId}`)) return false
          return !ignoreMatch.has(`${block.pageId}:${c.pageId}:${key}`)
        })
        if (visible.length === 0) {
          ignored++
          continue
        }
        const capKey = `${block.pageId}:${visible.map((c) => c.pageId).join(',')}`
        const seen = counts.get(capKey) ?? 0
        counts.set(capKey, seen + 1)
        if (seen >= MAX_MENTIONS_PER_TARGET) {
          more[capKey] = (more[capKey] ?? 0) + 1
          continue
        }
        findings.push({
          sourcePageId: block.pageId,
          blockId: block.id,
          index: start,
          match: text.slice(start, end),
          candidates: visible,
        })
      }
    }
  }
  findings.sort(
    (a, b) =>
      a.sourcePageId.localeCompare(b.sourcePageId) ||
      a.blockId.localeCompare(b.blockId) ||
      a.index - b.index,
  )
  return { findings, more, ignored }
}
