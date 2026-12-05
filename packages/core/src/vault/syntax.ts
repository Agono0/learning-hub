/**
 * Obsidian-only Markdown syntax, rewritten into what `importMarkdown` already reads.
 *
 * This is a pre-pass, not a second parser: it turns a few foreign constructs into the
 * forms the one Markdown reader understands, and leaves everything else alone.
 *
 * - `==text==` highlights become the inline span the editor stores (`bg` mark).
 * - Callout aliases (`[!abstract]`, `[!faq]`, `[!bug]` ...) map to the eight kinds the
 *   editor has. An unknown kind becomes `note`, so the callout still renders as a callout.
 *   The fold marker (`[!tip]-` or `[!tip]+`) is dropped: callouts here do not fold.
 * - Block ids (` ^abc123` at the end of a line) are dropped. They only exist so other
 *   notes can point at the line; the link rewriter already keeps the words of those links.
 *
 * Code (fenced or inline) is never touched.
 */
import { codeRanges } from './wikilinks'

/** Obsidian callout names mapped to the kinds the editor supports. */
export const CALLOUT_ALIASES: Record<string, string> = {
  note: 'note',
  abstract: 'info',
  summary: 'info',
  tldr: 'info',
  info: 'info',
  todo: 'info',
  tip: 'tip',
  hint: 'tip',
  important: 'tip',
  success: 'success',
  check: 'success',
  done: 'success',
  question: 'question',
  help: 'question',
  faq: 'question',
  warning: 'warning',
  caution: 'warning',
  attention: 'warning',
  failure: 'danger',
  fail: 'danger',
  missing: 'danger',
  danger: 'danger',
  error: 'danger',
  bug: 'danger',
  example: 'note',
  quote: 'quote',
  cite: 'quote',
}

/** The highlight color written for `==text==`. */
export const HIGHLIGHT_BG = 'yellow'

export function normalizeObsidianSyntax(text: string): string {
  if (!/==|\[!|\^/.test(text)) return text
  const code = codeRanges(text)
  const inCode = (i: number) => code.some(([a, b]) => i >= a && i < b)
  let out = ''
  let offset = 0
  for (const line of text.split('\n')) {
    const start = offset
    offset += line.length + 1
    if (inCode(start)) {
      out += line + '\n'
      continue
    }
    let l = line
    // Callout header: `> [!kind]+ Title`, at any quote depth.
    l = l.replace(
      /^((?:[ \t]*>)+[ \t]*)\[!([A-Za-z0-9_-]+)\][+-]?/,
      (_m, lead: string, kind: string) => {
        return `${lead}[!${CALLOUT_ALIASES[kind.toLowerCase()] ?? 'note'}]`
      },
    )
    // Trailing block id. Not on a line that is only an id (it then labels the block above).
    l = l.replace(/([^\s])[ \t]+\^[A-Za-z0-9-]+[ \t]*$/, '$1')
    if (/^[ \t]*\^[A-Za-z0-9-]+[ \t]*$/.test(l)) l = ''
    // Highlights, outside inline code on this line.
    if (l.includes('==')) {
      const lineCode = codeRanges(l)
      l = l.replace(/==(?=\S)([^=\n]*?\S)==/g, (m, inner: string, at: number) =>
        lineCode.some(([a, b]) => at >= a && at < b)
          ? m
          : `<span data-lh='${JSON.stringify({ bg: HIGHLIGHT_BG })}'>${inner}</span>`,
      )
    }
    out += l + '\n'
  }
  return out.slice(0, -1)
}
