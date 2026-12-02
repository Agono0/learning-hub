/**
 * Footnote rules (spec 05.36, KNW-500 and KNW-501).
 *
 * Presentation lives in `../blocks/footnotes`: that module numbers and renders
 * what a document already contains. This one owns the rules a document has to
 * satisfy before it is rendered, and the rewrite inline footnotes need:
 *
 *  - a label is 1 to 30 characters of letters, digits or hyphen (Arabic letters
 *    included, so an Arabic page can label its own notes);
 *  - an inline footnote `^[text]` creates both the marker and the note;
 *  - a footnote inside code is not a footnote (KNW-500 rule 8);
 *  - a page holds at most 500 footnotes (KNW-501 rule 7).
 */

/** Longest label KNW-500 rule 3 allows. */
export const FOOTNOTE_LABEL_MAX_LENGTH = 30

/** Most footnotes one page may hold, KNW-501 rule 7. */
export const FOOTNOTE_MAX_PER_PAGE = 500

const LABEL_RE = /^[\p{L}\p{Nd}-]+$/u

/**
 * True when `label` is a legal footnote label: 1 to 30 characters, each a
 * letter, a decimal digit or a hyphen. Length counts code points, not UTF-16
 * units, so an Arabic label is measured the way a person reads it.
 */
export function isValidFootnoteLabel(label: string): boolean {
  const points = Array.from(label)
  if (points.length < 1 || points.length > FOOTNOTE_LABEL_MAX_LENGTH) return false
  return LABEL_RE.test(label)
}

const FENCE_RE = /^\s*(`{3,}|~{3,})/

/** Mask the inline code spans of one line: same length, backticks replaced by spaces. */
function maskInlineCode(line: string): string {
  let out = line
  let i = 0
  while (i < line.length) {
    if (line[i] !== '`') {
      i++
      continue
    }
    const start = i
    let run = 0
    while (line[i + run] === '`') run++
    let j = i + run
    let close = -1
    while (j < line.length) {
      if (line[j] === '`') {
        let other = 0
        while (line[j + other] === '`') other++
        if (other === run) {
          close = j
          break
        }
        j += other
        continue
      }
      j++
    }
    if (close === -1) {
      // An unmatched run is literal text, so it hides nothing.
      i = start + run
      continue
    }
    const end = close + run
    out = out.slice(0, start) + ' '.repeat(end - start) + out.slice(end)
    i = end
  }
  return out
}

/**
 * Replace fenced blocks and inline code spans with spaces, keeping every other
 * character and every newline where it was. A footnote inside code is not a
 * footnote (KNW-500 rule 8), and masking rather than deleting keeps offsets and
 * line numbers valid against the original document.
 */
export function maskCodeSpans(doc: string): string {
  const lines = doc.split('\n')
  const out: string[] = []
  let inFence = false
  let fenceChar = ''
  for (const line of lines) {
    const fence = FENCE_RE.exec(line)
    if (fence) {
      const char = fence[1][0]
      if (!inFence) {
        inFence = true
        fenceChar = char
      } else if (char === fenceChar) {
        inFence = false
      }
      out.push(' '.repeat(line.length))
      continue
    }
    out.push(inFence ? ' '.repeat(line.length) : maskInlineCode(line))
  }
  return out.join('\n')
}
