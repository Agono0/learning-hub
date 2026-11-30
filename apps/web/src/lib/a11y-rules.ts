/**
 * Static accessibility rules over component source (spec 22/06 REL-701). The
 * rule list is data. A rule that cannot pass yet goes in KNOWN_EXCEPTIONS with
 * a reason and a date, and the list is capped so it cannot grow into a
 * permanent allow list. Source-level only: it complements the rendered axe run.
 */
export interface A11yRule {
  id: string
  summary: string
  /** Returns the 1-based line numbers that break the rule in `source`. */
  check: (source: string) => number[]
}

const lineOf = (source: string, index: number): number => source.slice(0, index).split('\n').length

function tagBlocks(source: string, tag: string): Array<{ text: string; index: number }> {
  const out: Array<{ text: string; index: number }> = []
  const re = new RegExp(`<${tag}\\b`, 'g')
  let m: RegExpExecArray | null
  while ((m = re.exec(source))) {
    // The opening tag ends at the first '>' that is not part of '=>' or inside braces.
    let depth = 0
    let i = m.index + m[0].length
    for (; i < source.length; i++) {
      const c = source[i]
      if (c === '{') depth++
      else if (c === '}') depth--
      else if (c === '>' && depth === 0 && source[i - 1] !== '=') break
    }
    out.push({ text: source.slice(m.index, i + 1), index: m.index })
  }
  return out
}

export const A11Y_RULES: readonly A11yRule[] = [
  {
    id: 'img-alt',
    summary: 'Every image has a text alternative (alt="" marks it decorative).',
    check: (s) =>
      tagBlocks(s, 'img')
        .filter((b) => !/\balt\s*=/.test(b.text) && !/\{\.\.\./.test(b.text))
        .map((b) => lineOf(s, b.index)),
  },
  {
    id: 'no-positive-tabindex',
    summary: 'No element sets tabIndex above zero.',
    check: (s) => {
      const out: number[] = []
      const re = /tabIndex\s*=\s*\{?\s*["']?(\d+)/g
      let m: RegExpExecArray | null
      while ((m = re.exec(s))) if (Number(m[1]) > 0) out.push(lineOf(s, m.index))
      return out
    },
  },
]

export interface KnownException {
  rule: string
  file: string
  reason: string
  /** YYYY-MM-DD the exception was recorded. */
  since: string
}

export const MAX_KNOWN_EXCEPTIONS = 10
export const KNOWN_EXCEPTIONS: readonly KnownException[] = []
