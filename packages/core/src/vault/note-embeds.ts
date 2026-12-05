/**
 * Note embeds: `![[Other note]]`, `![[Other note#Heading]]`, `![[Other note#^block]]`.
 *
 * Obsidian shows the embedded text inside the page. This app has no live transclusion
 * block, so the importer copies the text in once, as a quote callout headed by a link to
 * the source note. The copy keeps the words readable where the embed stood, and the link
 * says where it came from. It does not update when the source changes.
 *
 * This module only finds and cuts the text. It reads the raw note body (block ids still
 * in place) so `#^block` embeds can find their paragraph.
 */
import { codeRanges } from './wikilinks'

/** Longest text copied in by one embed; a longer one stays a plain link. */
export const MAX_EMBED_CHARS = 20_000

/** A whole-line note embed: leading space, `![[target#anchor|alias]]`, nothing else. */
export const EMBED_LINE = /^[ \t]*!\[\[([^\]|#]+)(?:#([^\]|]*))?(?:\|[^\]]*)?\]\][ \t]*$/

/** Offsets where each line starts, for checking a line against fenced code. */
export function lineStarts(text: string): number[] {
  const out: number[] = []
  let at = 0
  for (const line of text.split('\n')) {
    out.push(at)
    at += line.length + 1
  }
  return out
}

/** The part of `raw` an embed with this anchor points at, or null when it is not found. */
export function sliceForEmbed(raw: string, anchor: string | undefined): string | null {
  const text = raw.replace(/\r\n?/g, '\n').trim()
  if (text === '') return null
  if (!anchor) return text.length <= MAX_EMBED_CHARS ? text : null
  const lines = text.split('\n')
  const code = codeRanges(text)
  const starts = lineStarts(text)
  const inCode = (i: number) => code.some(([a, b]) => (starts[i] ?? 0) >= a && (starts[i] ?? 0) < b)
  let out: string | null = null
  if (anchor.startsWith('^')) {
    const id = anchor.slice(1)
    const marker = new RegExp(`(^|\\s)\\^${id.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')}\\s*$`)
    const at = lines.findIndex((l, i) => !inCode(i) && marker.test(l))
    if (at === -1) return null
    let from = at
    let to = at
    if (lines[at]!.trim().startsWith('^')) {
      // The id sits alone under the block it labels: take that block.
      to = at - 1
      from = to
    }
    // Walk up to the start of the paragraph; a heading line above is its own block.
    while (from > 0 && lines[from - 1]!.trim() !== '' && !/^#{1,6}[ \t]/.test(lines[from - 1]!))
      from -= 1
    out = lines
      .slice(from, to + 1)
      .join('\n')
      .replace(marker, '')
  } else {
    const want = anchor.trim().toLowerCase()
    const head = /^(#{1,6})[ \t]+(.*?)[ \t#]*$/
    const at = lines.findIndex((l, i) => {
      const m = !inCode(i) ? head.exec(l) : null
      return !!m && (m[2] as string).trim().toLowerCase() === want
    })
    if (at === -1) return null
    const level = (head.exec(lines[at] as string) as RegExpExecArray)[1]!.length
    let end = lines.length
    for (let i = at + 1; i < lines.length; i += 1) {
      const m = inCode(i) ? null : head.exec(lines[i] as string)
      if (m && (m[1] as string).length <= level) {
        end = i
        break
      }
    }
    out = lines.slice(at, end).join('\n')
  }
  out = out.trim()
  return out === '' || out.length > MAX_EMBED_CHARS ? null : out
}

/** The text as a quote callout headed by `title` (already a link or plain words). */
export function quoteEmbed(title: string, body: string): string {
  // A nested embed is not expanded again: it would loop on notes that embed each other.
  const flat = body.replace(/!\[\[/g, '[[')
  const lines = flat.split('\n').map((l) => (l.trim() === '' ? '>' : `> ${l}`))
  return [`> [!quote] ${title}`, ...lines].join('\n')
}
