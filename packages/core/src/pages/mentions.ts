/**
 * Unlinked mentions (Obsidian parity): text in other pages that names this page
 * (its title or an alias) without being a link. Pure: callers pass the blocks.
 */
import type { Block } from '../blocks/tree'
import { toPlainText } from '../blocks/text'
import { normalizePageTarget } from './links'

export interface UnlinkedMention {
  pageId: string
  blockId: string
  /** The matched text as written. */
  match: string
  /** Character offset of the match in the block's plain text. */
  index: number
}

function isWordChar(ch: string | undefined): boolean {
  return ch !== undefined && /[\p{L}\p{N}_]/u.test(ch)
}

/**
 * Find whole-word, case-insensitive mentions of any of `names` in plain-text
 * runs. Text that is already a link run (a ref) or inside inline code is never a
 * mention. A page never mentions itself. At most `limit` results.
 */
export function findUnlinkedMentions(
  blocks: readonly Block[],
  targetPageId: string,
  names: readonly string[],
  limit = 200,
): UnlinkedMention[] {
  const wanted = [...new Set(names.map((n) => n.trim()).filter((n) => n.length >= 2))].sort(
    (a, b) => b.length - a.length,
  )
  if (!wanted.length) return []
  const out: UnlinkedMention[] = []
  for (const block of blocks) {
    if (block.pageId === targetPageId || block.deletedAt !== null) continue
    let text = ''
    for (const run of block.text) {
      // Links, code spans and other objects are masked so they cannot match.
      if (run.ref || run.m?.code) text += ' '.repeat(Math.max(run.t.length, 1))
      else text += run.t
    }
    if (!text.trim()) continue
    const folded = text.toLocaleLowerCase('en')
    const taken: Array<[number, number]> = []
    for (const name of wanted) {
      const needle = name.toLocaleLowerCase('en')
      let from = 0
      for (;;) {
        const at = folded.indexOf(needle, from)
        if (at < 0) break
        from = at + needle.length
        if (isWordChar(text[at - 1]) || isWordChar(text[at + needle.length])) continue
        if (taken.some(([a, b]) => at < b && at + needle.length > a)) continue
        taken.push([at, at + needle.length])
        out.push({
          pageId: block.pageId,
          blockId: block.id,
          match: text.slice(at, at + needle.length),
          index: at,
        })
        if (out.length >= limit) return out
      }
    }
  }
  return out
}

/** Names a page answers to: its title plus aliases, folded like link targets and deduplicated. */
export function pageNames(title: string, aliases: readonly string[]): string[] {
  const seen = new Set<string>()
  const out: string[] = []
  for (const n of [title, ...aliases]) {
    const key = normalizePageTarget(n)
    if (!key || seen.has(key)) continue
    seen.add(key)
    out.push(n)
  }
  return out
}

/** Plain text of a block, exported for callers building snippets around a mention. */
export function blockPlainText(block: Block): string {
  return toPlainText(block.text)
}
