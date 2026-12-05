/**
 * Filling template placeholders under the page-designer rules (DSG-401).
 *
 * AS-BUILT: `./variables.ts` already fills declared variables with defaults and reports required
 * ones. This module adds the rules that file does not carry, and leaves its behavior untouched:
 * placeholders inside code are never filled, an unknown placeholder stays visible as literal text
 * and is flagged for the preview, a prompted value is trimmed and capped at 200 characters and
 * escaped as text, and filling is a single pass so a value containing `{{` is never re-expanded.
 */

export const MAX_PROMPT_VALUE_CHARS = 200
const TOKEN = /\{\{\s*([\w.-]+)\s*\}\}/g

export interface FillResult {
  body: string
  /** Placeholders that had no value and stayed literal, in first-seen order. */
  unknown: string[]
  /** Placeholders that were filled, in first-seen order. */
  filled: string[]
}

/** Escape a value so it can only ever be text, never markup. */
export function escapeAsText(value: string): string {
  return value
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#39;')
}

/** Trim, then cap at the published length; the cap counts characters, not bytes. */
export function normalizePromptValue(value: string): string {
  return [...value.trim()].slice(0, MAX_PROMPT_VALUE_CHARS).join('')
}

/** Ranges of fenced code blocks and inline code spans, where placeholders are left alone (rule 4). */
export function codeRanges(body: string): Array<[number, number]> {
  const ranges: Array<[number, number]> = []
  const fence = /```[\s\S]*?```|~~~[\s\S]*?~~~/g
  for (let match = fence.exec(body); match; match = fence.exec(body)) {
    ranges.push([match.index, match.index + match[0].length])
  }
  const inline = /`[^`\n]+`/g
  for (let match = inline.exec(body); match; match = inline.exec(body)) {
    const start = match.index
    const end = start + match[0].length
    if (!ranges.some(([from, to]) => start >= from && end <= to)) ranges.push([start, end])
  }
  return ranges
}

function inCode(index: number, ranges: readonly [number, number][]): boolean {
  return ranges.some(([from, to]) => index >= from && index < to)
}

/**
 * Fill one pass over the body. A token with a value is replaced by its escaped value; a token with
 * no value stays exactly as written and is reported, so the preview can flag it (rule 1).
 */
export function fillTemplate(
  body: string,
  values: Readonly<Record<string, string>>,
  options: { escape?: boolean } = {},
): FillResult {
  const ranges = codeRanges(body)
  const unknown: string[] = []
  const filled: string[] = []
  const escape = options.escape ?? true

  const out = body.replace(TOKEN, (token: string, name: string, offset: number) => {
    if (inCode(offset, ranges)) return token
    const raw = values[name]
    if (raw === undefined) {
      if (!unknown.includes(name)) unknown.push(name)
      return token
    }
    const value = normalizePromptValue(raw)
    if (!filled.includes(name)) filled.push(name)
    return escape ? escapeAsText(value) : value
  })

  return { body: out, unknown, filled }
}
