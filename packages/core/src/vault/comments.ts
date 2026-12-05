/**
 * Obsidian comments: `%% text %%` is hidden in reading view and meant for the author only.
 * Importing them as visible text would leak private notes into the page, so the importer
 * removes them before it reads links or blocks.
 *
 * Rules, matching Obsidian:
 * - `%%` pairs may span lines. An unpaired `%%` stays text (nothing is hidden by accident).
 * - Comments inside code (fenced or inline) are code, not comments.
 * - A comment that sat alone on its lines leaves no blank line behind.
 */
import { codeRanges } from './wikilinks'

export function stripObsidianComments(text: string): string {
  if (!text.includes('%%')) return text
  const code = codeRanges(text)
  const inCode = (i: number) => code.some(([a, b]) => i >= a && i < b)
  let out = ''
  let i = 0
  while (i < text.length) {
    const open = text.indexOf('%%', i)
    if (open === -1) break
    if (inCode(open)) {
      out += text.slice(i, open + 2)
      i = open + 2
      continue
    }
    // Find the closing marker, skipping any that sit in code.
    let close = text.indexOf('%%', open + 2)
    while (close !== -1 && inCode(close)) close = text.indexOf('%%', close + 2)
    if (close === -1) break // unpaired: keep the rest as text
    let before = text.slice(i, open)
    let after = close + 2
    // A comment alone on its line(s) takes its line break with it.
    const lineStart = before.lastIndexOf('\n') + 1
    const aloneBefore =
      /^[ \t]*$/.test(before.slice(lineStart)) &&
      (lineStart > 0 || out === '' || out.endsWith('\n'))
    if (aloneBefore && /^[ \t]*(\r?\n|$)/.test(text.slice(after))) {
      before = before.slice(0, lineStart)
      after += (/^[ \t]*(\r?\n)?/.exec(text.slice(after)) as RegExpExecArray)[0].length
    }
    out += before
    i = after
  }
  return out + text.slice(i)
}
