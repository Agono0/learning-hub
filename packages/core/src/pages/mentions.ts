/**
 * Unlinked mentions (Obsidian parity): text in other pages that names this page
 * (its title or an alias) without being a link. Pure: callers pass the blocks.
 */
import type { Block } from '../blocks/tree'
import { toPlainText, type Run } from '../blocks/text'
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

/**
 * "Link it": turn one unlinked mention into a link to the page, written by title like a typed
 * wikilink, so the rename refactor keeps it current. `index` and `match` come from `findUnlinkedMentions`; the plain text at `index` must
 * still read `match` (case-folded), otherwise the block changed since the mention was listed and
 * nothing is touched. Only a plain run is split; marks on it stay on the text before and after,
 * and the new link carries the text as written, so the visible words do not change.
 * Returns the new runs, or null when the mention is gone.
 */
export function linkMentionInRuns(
  runs: readonly Run[],
  index: number,
  match: string,
  target: { pageId: string; title: string },
): Run[] | null {
  let at = 0
  const out: Run[] = []
  let done = false
  for (const run of runs) {
    const start = at
    at += run.t.length
    if (done || index < start || index + match.length > at || run.ref || run.m?.code) {
      out.push(run)
      continue
    }
    const local = index - start
    if (run.t.slice(local, local + match.length) !== match) {
      out.push(run)
      continue
    }
    if (local > 0) out.push({ ...run, t: run.t.slice(0, local) })
    out.push({
      t: match,
      ref: {
        kind: 'page',
        title: target.title,
        ...(match !== target.title ? { alias: match } : {}),
      },
    })
    if (local + match.length < run.t.length)
      out.push({ ...run, t: run.t.slice(local + match.length) })
    done = true
  }
  return done ? out : null
}

export interface PageMention {
  targetPageId: string
  blockId: string
  /** The matched text as written. */
  match: string
  /** Character offset of the match in the block's masked plain text. */
  index: number
}

/**
 * The inverse of `findUnlinkedMentions`: which other pages this page's own blocks name, in one pass
 * over the blocks instead of one pass per target page. The masking and word boundaries are the same,
 * so a link or a code span never counts as a mention twice. A page never mentions itself, and the
 * longest name wins, so "Annual Report" is not also counted as "Report".
 */
export function findMentionsInPage(input: {
  blocks: readonly Block[]
  pages: ReadonlyMap<
    string,
    { id: string; title: string; workspaceId: string; deletedAt: number | null }
  >
  aliasesByPage: ReadonlyMap<string, readonly string[]>
  limit?: number
}): PageMention[] {
  const limit = input.limit ?? 500
  const names: Array<{ needle: string; pageId: string }> = []
  for (const page of input.pages.values()) {
    if (page.deletedAt !== null) continue
    for (const name of pageNames(page.title, input.aliasesByPage.get(page.id) ?? [])) {
      const needle = name.trim().toLocaleLowerCase('en')
      if (needle.length < 2) continue
      names.push({ needle, pageId: page.id })
    }
  }
  names.sort((a, b) => b.needle.length - a.needle.length)
  const out: PageMention[] = []
  for (const block of input.blocks) {
    if (block.deletedAt !== null) continue
    let text = ''
    for (const run of block.text) {
      if (run.ref || run.m?.code) text += ' '.repeat(Math.max(run.t.length, 1))
      else text += run.t
    }
    if (!text.trim()) continue
    const folded = text.toLocaleLowerCase('en')
    const taken: Array<[number, number]> = []
    for (const { needle, pageId } of names) {
      if (pageId === block.pageId) continue
      let from = 0
      for (;;) {
        const at = folded.indexOf(needle, from)
        if (at < 0) break
        from = at + needle.length
        if (isWordChar(text[at - 1]) || isWordChar(text[at + needle.length])) continue
        if (taken.some(([a, b]) => at < b && at + needle.length > a)) continue
        taken.push([at, at + needle.length])
        out.push({
          targetPageId: pageId,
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
