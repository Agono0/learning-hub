/**
 * Turns a catalog template into a matcher for the sentences it renders.
 *
 * check-copy-literals used to compare a test literal with the raw template, so `{days} days ago`
 * only matched a test that typed the braces. A test asserts what the user reads, which is the
 * rendered sentence ("21 days ago"). This reads the same template syntax as `formatMessage` (a
 * `{name}` argument, and `{name, plural|select|selectordinal, case {body} ...}` with `#` for the
 * number) and builds a regular expression that accepts any rendering.
 *
 * Two comparisons, because a test does not always assert the whole sentence:
 * - `renderedHit`: the literal is a whole rendering of one template.
 * - `fragmentHit`: the literal is a contiguous piece of one rendering, as `toContain('Overdue by 3
 *   days')` asserts a piece of "Overdue by {days} days". Only templates with an argument take part:
 *   a piece of an argument-less string is a piece of static copy, and the raw-literal check already
 *   owns those, so matching them here would only add noise. A fragment must carry at least
 *   MIN_FIXED fixed characters of the template and at most 40% of the literal may be the template's
 *   arguments, so "the answer" cannot match everything.
 * - A regex literal (`getByText(/Overdue by \d+ days/)`) is turned into the same shape: a regex
 *   wildcard is an argument, so `\d+` reads as `{days}` and the rest is fixed text.
 *
 * Blind spots, on purpose and written down (#3941):
 * - A template with fewer than MIN_FIXED fixed characters ("{n}", "{count} items") is skipped: it
 *   would match unrelated strings, and a wrong finding mutes the gate faster than a missed one.
 * - A fragment of a template with no argument is not matched (see above).
 * - A fragment that is mostly a sentence the test invented around one argument is not matched: at
 *   most 40% of the literal may be template arguments.
 * - Two templates that accept the same literal tie; the one with more fixed text wins, and an exact
 *   tie is not a finding.
 * - Concatenated copy, `${a} ${b}`, and text built in a component is not seen.
 * - Arabic copy is not matched: only English templates are indexed.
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
  const fragWord = new Map()
  for (const { pair, value } of templates) {
    const matcher = templateMatcher(value)
    const alts = /\{\s*\w+/.test(value) ? templateTokens(value) : null
    if (alts) {
      for (const tokens of alts) {
        const fixed = fixedChars(tokens)
        if (fixed < MIN_FIXED) continue
        const entry = { pair, tokens, fixed }
        for (const word of fixedWords(value)) {
          if (!fragWord.has(word)) fragWord.set(word, [])
          fragWord.get(word).push(entry)
        }
      }
    }
    if (!matcher) continue
    const entry = { pair, ...matcher }
    for (const word of fixedWords(value)) {
      if (!byWord.has(word)) byWord.set(word, [])
      byWord.get(word).push(entry)
    }
    if (!byPair.has(pair)) byPair.set(pair, [])
    byPair.get(pair).push(entry)
  }
  return { byWord, byPair, frag: { byWord: fragWord } }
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

/** A character a regex wildcard stands for in a literal: it aligns with a template's argument. */
export const WILDCARD = '\u0000'

/** Least fixed text a fragment must carry from the template, and the most it may leave to arguments. */
export const MIN_FRAGMENT = 12
export const MIN_FIXED_SHARE = 0.6

const HOLE = { h: true }

/**
 * The token lists a template can render as: fixed text and arguments, one list per plural/select
 * case. Null when the template is not in the syntax `formatMessage` reads.
 */
export function templateTokens(template, inPlural = false, depth = 0) {
  if (depth > 3) return null
  let alts = [[]]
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
        alts = alts.map((a) => [...a, HOLE])
      } else {
        const bodies = caseBodies(head[3])
        if (!bodies || bodies.length === 0) return null
        const sub = bodies.map((b) => templateTokens(b, head[2] !== 'select', depth + 1))
        if (sub.some((x) => x === null)) return null
        const next = []
        for (const a of alts) for (const x of sub) for (const b of x) next.push([...a, ...b])
        if (next.length > 16) return null
        alts = next
      }
      i = close + 1
    } else if (ch === '#' && inPlural) {
      alts = alts.map((a) => [...a, HOLE])
      i += 1
    } else {
      let j = i
      while (j < template.length && template[j] !== '{' && !(template[j] === '#' && inPlural))
        j += 1
      const text = template.slice(i, j)
      alts = alts.map((a) => [...a, { f: text }])
      i = j
    }
  }
  return alts
}

const fixedChars = (tokens) => tokens.reduce((n, t) => n + (t.f ? t.f.length : 0), 0)

/**
 * Fixed characters a literal shares with one token list, or -1 when it is not a fragment of it.
 *
 * A fragment may start and end anywhere: inside fixed text (at a word start) or in an argument. A
 * WILDCARD in the literal only lines up with an argument, which is how a regex literal is read.
 */
function fragmentFixed(tokens, text, minFixed) {
  const n = tokens.length
  const L = text
  const memo = new Map()
  const go = (i, p) => {
    if (p === L.length) return 0
    if (i >= n) return -1
    const key = i * 4096 + p
    const seen = memo.get(key)
    if (seen !== undefined) return seen
    let best = -1
    const t = tokens[i]
    if (L[p] === WILDCARD) {
      if (t.h) {
        const sub = go(i + 1, p + 1)
        if (sub >= 0) best = sub
      }
      memo.set(key, best)
      return best
    }
    if (t.f) {
      if (L.startsWith(t.f, p)) {
        const sub = go(i + 1, p + t.f.length)
        if (sub >= 0) best = sub + t.f.length
      }
      const rest = L.slice(p)
      if (rest.length > 0 && rest.length <= t.f.length && t.f.startsWith(rest)) {
        if (rest.length > best) best = rest.length
      }
    } else {
      for (let k = 1; k <= 60 && p + k <= L.length; k += 1) {
        if (L[p + k - 1] === '\n') break
        if (L[p + k - 1] === WILDCARD) continue
        const sub = go(i + 1, p + k)
        if (sub > best) best = sub
      }
    }
    memo.set(key, best)
    return best
  }
  let best = -1
  for (let i = 0; i < n; i += 1) {
    const t = tokens[i]
    if (!t.f) {
      const sub = go(i, 0)
      if (sub > best) best = sub
      continue
    }
    for (let off = 0; off < t.f.length; off += 1) {
      // A fragment starts at a word, not mid-word: "ays ago" is not an assertion of anything.
      if (off > 0 && /[\p{L}\p{N}]/u.test(t.f[off - 1])) continue
      const avail = t.f.slice(off)
      if (avail.length >= L.length) {
        if (avail.startsWith(L) && L.length > best) best = L.length
        continue
      }
      if (L.startsWith(avail)) {
        const sub = go(i + 1, avail.length)
        if (sub >= 0 && sub + avail.length > best) best = sub + avail.length
      }
    }
  }
  return best >= minFixed ? best : -1
}

/** The template a literal is a piece of, or undefined (no match, too much argument, or a tie). */
export function fragmentHit(index, text) {
  if (text.length < MIN_FRAGMENT || !index.frag) return undefined
  let best
  let tie = false
  const tried = new Set()
  for (const word of wordsOf(text)) {
    for (const entry of index.frag.byWord.get(word) ?? []) {
      if (tried.has(entry)) continue
      tried.add(entry)
      const fixed = fragmentFixed(entry.tokens, text, MIN_FIXED)
      if (fixed < 0 || fixed < Math.ceil(MIN_FIXED_SHARE * text.length)) continue
      if (!best || entry.fixed > best.fixed) {
        best = entry
        tie = false
      } else if (entry.fixed === best.fixed && entry.pair !== best.pair) tie = true
    }
  }
  return tie ? undefined : best
}

/** A regex literal's source as the literal shape above: anchors dropped, wildcards kept. */
export function regexText(source) {
  let s = source
  s = s.replace(/^\^/, '').replace(/(?<!\\)\$$/, '')
  s = s.replace(/\[[^\]]*\]/g, WILDCARD)
  s = s.replace(/\\[dDwWsSbB]\+?/g, WILDCARD)
  s = s.replace(/\.\*\??|\.\+\??|\.\{[^}]*\}/g, WILDCARD)
  s = s.replace(/\\[nrt]/g, ' ')
  s = s.replace(/\\([^nrt])/g, '$1')
  s = s.replace(/\u0000[+*?]/g, WILDCARD)
  s = s.replace(/[()]/g, '')
  return s
}

/** True when the literal sits on a line as the title of a test or suite: prose, not an assertion. */
export function isTestTitle(line, text) {
  const at = line.indexOf(text)
  if (at === -1) return false
  const before = line.slice(0, at).replace(/['"`]$/, '')
  return /\b(?:it|test|describe)(?:\.\w+)*(?:\.each\([^)]*\))?\(\s*$/.test(before)
}
