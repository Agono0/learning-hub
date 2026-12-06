/**
 * Turns a catalog template into a matcher for the sentences it renders.
 *
 * check-copy-literals used to compare a test literal with the raw template, so `{days} days ago`
 * only matched a test that typed the braces. A test asserts what the user reads, which is the
 * rendered sentence ("21 days ago"). This reads the same template syntax as `formatMessage` (a
 * `{name}` argument, and `{name, plural|select|selectordinal, case {body} ...}` with `#` for the
 * number) and builds a regular expression that accepts any rendering.
 *
 * Blind spots, on purpose and written down (#3941):
 * - Only a whole literal is matched. `toContain('21 days')`, a fragment, is not a rendering of any
 *   template and is invisible.
 * - A template with fewer than MIN_FIXED fixed characters ("{n}", "{count} items") is skipped: it
 *   would match unrelated strings, and a wrong finding mutes the gate faster than a missed one.
 * - Two templates that accept the same literal tie; the one with more fixed text wins, and an exact
 *   tie is not a finding.
 * - Concatenated copy, `${a} ${b}`, and text built in a component is not seen.
 */
export const MIN_FIXED = 12

const esc = (s) => s.replace(/[.*+?^$()|[\]\\{}\/]/g, '\\$&')

/** Index of the brace that closes the one opened at `open`, or -1. */
function closeOf(s, open) {
  let depth = 0
  for (let i = open; i < s.length; i += 1) {
    if (s[i] === '{') depth += 1
    else if (s[i] === '}') {
      depth -= 1
      if (depth === 0) return i
    }
  }
  return -1
}

/** Cases of a plural/select body: `one {# page} other {# pages}` -> bodies. */
function caseBodies(rest) {
  const bodies = []
  let i = 0
  while (i < rest.length) {
    const open = rest.indexOf('{', i)
    if (open === -1) break
    const close = closeOf(rest, open)
    if (close === -1) return null
    bodies.push(rest.slice(open + 1, close))
    i = close + 1
  }
  return bodies
}

/** `{ source, fixed }`: the regex source for a template body and its count of fixed characters. */
function build(template, inPlural) {
  let source = ''
  let fixed = 0
  let i = 0
  while (i < template.length) {
    const ch = template[i]
    if (ch === '{') {
      const close = closeOf(template, i)
      if (close === -1) return null
      const inner = template.slice(i + 1, close)
      const head = /^\s*(\w+)\s*(?:,\s*(plural|selectordinal|select)\s*,([\s\S]*))?$/.exec(inner)
      if (!head) return null
      if (head[2] === undefined) {
        source += '[^\\n]{1,60}?'
      } else {
        const bodies = caseBodies(head[3])
        if (!bodies || bodies.length === 0) return null
        const parts = bodies.map((b) => build(b, head[2] !== 'select'))
        if (parts.some((p) => p === null)) return null
        source += `(?:${parts.map((p) => p.source).join('|')})`
        fixed += Math.min(...parts.map((p) => p.fixed))
      }
      i = close + 1
    } else if (ch === '#' && inPlural) {
      source += '[\\d,.\u066b\u066c\u0660-\u0669]+'
      i += 1
    } else {
      source += esc(ch)
      fixed += 1
      i += 1
    }
  }
  return { source, fixed }
}

/**
 * Matcher for one template, or null when it has no argument (the raw literal check already covers
 * it) or too little fixed text to match safely.
 */
export function templateMatcher(template) {
  if (!/\{\s*\w+/.test(template)) return null
  const built = build(template, false)
  if (!built || built.fixed < MIN_FIXED) return null
  return { regex: new RegExp(`^${built.source}$`), fixed: built.fixed }
}

/** Words of a template's text, arguments and plural keywords left out: its index keys. */
const fixedWords = (v) => [
  ...new Set(
    v
      .replace(/\{\s*\w+\s*,\s*(?:plural|selectordinal|select)\s*,/g, ' ')
      .replace(/\{\s*\w+\s*\}/g, ' ')
      .replace(/(?:^|\s)(?:one|other|few|many|two|zero|=\d+)\s*(?=\{)/g, ' ')
      .split(/[^\p{L}]+/u)
      .filter((w) => w.length >= 4)
      .map((w) => w.toLowerCase()),
  ),
]

const wordsOf = (text) =>
  new Set(
    text
      .toLowerCase()
      .split(/[^\p{L}]+/u)
      .filter((w) => w.length >= 4),
  )

/**
 * Index of `{ pair, value }` templates (pair is `<catalog file>:<key>`), keyed by the longest fixed
 * word so a literal is only tried against templates that share a word with it.
 */
export function buildRenderedIndex(templates) {
  const byWord = new Map()
  const byPair = new Map()
  for (const { pair, value } of templates) {
    const matcher = templateMatcher(value)
    if (!matcher) continue
    const entry = { pair, ...matcher }
    for (const word of fixedWords(value)) {
      if (!byWord.has(word)) byWord.set(word, [])
      byWord.get(word).push(entry)
    }
    if (!byPair.has(pair)) byPair.set(pair, [])
    byPair.get(pair).push(entry)
  }
  return { byWord, byPair }
}

/** The template a literal is a rendering of, or undefined (no match, or a tie on fixed text). */
export function renderedHit(index, text) {
  if (text.length < 12 || text.includes('${') || !/\s/.test(text)) return undefined
  let best
  let tie = false
  const tried = new Set()
  for (const word of wordsOf(text)) {
    for (const entry of index.byWord.get(word) ?? []) {
      if (tried.has(entry)) continue
      tried.add(entry)
      if (!entry.regex.test(text)) continue
      if (!best || entry.fixed > best.fixed) {
        best = entry
        tie = false
      } else if (entry.fixed === best.fixed && entry.pair !== best.pair) tie = true
    }
  }
  return tie ? undefined : best
}

/** True when the literal sits on a line as the title of a test or suite: prose, not an assertion. */
export function isTestTitle(line, text) {
  const at = line.indexOf(text)
  if (at === -1) return false
  const before = line.slice(0, at).replace(/['"`]$/, '')
  return /\b(?:it|test|describe)(?:\.\w+)*(?:\.each\([^)]*\))?\(\s*$/.test(before)
}
