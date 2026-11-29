/**
 * Finding and rewriting Obsidian links inside Markdown text.
 *
 * Obsidian writes two link shapes that CommonMark does not know:
 *
 *   [[Target]]  [[Target#Heading]]  [[Target#^block]]  [[Target|shown text]]
 *   ![[image.png]]  ![[image.png|300]]  ![[Other note]]
 *
 * Standard Markdown images `![alt](path)` are scanned too, since vaults from other
 * tools use them. The scanner skips fenced code blocks and inline code, because a
 * `[[x]]` inside code is text, not a link.
 *
 * `rewriteLinks` is the single mutation entry point: it walks the same tokens and
 * lets the caller replace each one, so import and export never disagree about what
 * counts as a link.
 */

export interface WikiLink {
  kind: 'wikilink' | 'embed' | 'image'
  /** Start and end offsets of the whole token in the source text. */
  start: number
  end: number
  /** Raw token text. */
  raw: string
  /** The target without heading/block anchor and without the display part. */
  target: string
  /** The `#Heading` or `#^block` part without the `#`, or ''. */
  anchor: string
  /** Display text (`|alias`) or '' ; for embeds this may be a width like `300` or `300x200`. */
  alias: string
}

/** Ranges of the text that are code, which link scanning must skip. */
export function codeRanges(text: string): [number, number][] {
  const ranges: [number, number][] = []
  const fence = /^[ \t]{0,3}(`{3,}|~{3,})[^\n]*$/gm
  let open: { char: string; len: number; start: number } | null = null
  let m: RegExpExecArray | null
  while ((m = fence.exec(text)) !== null) {
    const marker = m[1] as string
    const lineEnd = m.index + m[0].length
    if (!open) open = { char: marker[0] as string, len: marker.length, start: m.index }
    else if (
      marker[0] === open.char &&
      marker.length >= open.len &&
      /^[ \t]{0,3}[`~]+[ \t]*$/.test(m[0])
    ) {
      ranges.push([open.start, lineEnd])
      open = null
    }
  }
  if (open) ranges.push([open.start, text.length])
  // Inline code spans outside fences.
  const inline = /(`+)(?!`)([\s\S]*?[^`])\1(?!`)/g
  while ((m = inline.exec(text)) !== null) {
    const start = m.index
    if (!ranges.some(([a, b]) => start >= a && start < b)) ranges.push([start, start + m[0].length])
  }
  return ranges.sort((a, b) => a[0] - b[0])
}

function inRanges(ranges: readonly [number, number][], at: number): boolean {
  for (const [a, b] of ranges) {
    if (a > at) return false
    if (at < b) return true
  }
  return false
}

/** Split `Target#anchor|alias` into parts. A `\|` inside a table cell is read as `|`. */
export function splitWikiBody(body: string): { target: string; anchor: string; alias: string } {
  const text = body.replace(/\\\|/g, '|')
  const bar = text.indexOf('|')
  const head = bar === -1 ? text : text.slice(0, bar)
  const alias = bar === -1 ? '' : text.slice(bar + 1).trim()
  const hash = head.indexOf('#')
  const target = (hash === -1 ? head : head.slice(0, hash)).trim()
  const anchor = hash === -1 ? '' : head.slice(hash + 1).trim()
  return { target, anchor, alias }
}

const TOKEN =
  /(!?)\[\[([^\[\]\n]+?)\]\]|!\[([^\]\n]*)\]\(((?:[^()\s]|\([^()\s]*\))+)(?:\s+"[^"\n]*")?\)/g

/** Every link-like token outside code, in source order. */
export function findLinks(text: string): WikiLink[] {
  const code = codeRanges(text)
  const out: WikiLink[] = []
  TOKEN.lastIndex = 0
  let m: RegExpExecArray | null
  while ((m = TOKEN.exec(text)) !== null) {
    if (inRanges(code, m.index)) continue
    if (m[2] !== undefined) {
      const { target, anchor, alias } = splitWikiBody(m[2])
      out.push({
        kind: m[1] === '!' ? 'embed' : 'wikilink',
        start: m.index,
        end: m.index + m[0].length,
        raw: m[0],
        target,
        anchor,
        alias,
      })
    } else {
      out.push({
        kind: 'image',
        start: m.index,
        end: m.index + m[0].length,
        raw: m[0],
        target: m[4] as string,
        anchor: '',
        alias: m[3] as string,
      })
    }
  }
  return out
}

/**
 * Replace tokens. `replace` returns the new text for a token, or `null` to keep it.
 * Offsets are applied back to front so earlier replacements never shift later ones.
 */
export function rewriteLinks(text: string, replace: (link: WikiLink) => string | null): string {
  const links = findLinks(text)
  let out = text
  for (let i = links.length - 1; i >= 0; i -= 1) {
    const link = links[i] as WikiLink
    const next = replace(link)
    if (next !== null) out = out.slice(0, link.start) + next + out.slice(link.end)
  }
  return out
}

/** Obsidian embed size hint: `300` or `300x200`. Returns the width in pixels or null. */
export function embedWidth(alias: string): number | null {
  const m = /^(\d{1,5})(?:x\d{1,5})?$/.exec(alias.trim())
  if (!m) return null
  const n = Number(m[1])
  return n > 0 ? n : null
}
