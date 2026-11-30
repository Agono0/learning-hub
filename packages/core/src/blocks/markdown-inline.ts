/**
 * Inline Markdown for rich text runs (BLK-009, BLK-021).
 *
 * `runsToMarkdown` writes runs as Markdown and `markdownToRuns` reads them back, so
 * that `markdownToRuns(runsToMarkdown(runs))` equals `normalizeRuns(runs)` for every
 * run the model can hold. What plain Markdown cannot say is written with small,
 * readable carriers:
 *
 *   bold, italic, strike, code, links      **x**  *x*  ~~x~~  `x`  [x](url)
 *   underline, superscript, subscript      <u>x</u>  <sup>x</sup>  <sub>x</sub>
 *   color, highlight, language hint        <span data-lh='{"color":"red"}'>x</span>
 *   page mention                           [[Title]]  [[Title|alias]]
 *   inline equation                        $tex$
 *   other inline objects                   <!--lh:ref {"kind":"date","iso":"..."}-->
 *
 * Every character that could be read as syntax is backslash escaped on export, so any
 * text round trips. A line break inside a block is a backslash at the end of the line
 * (the CommonMark hard break), and an empty line inside a block is a line holding just
 * a backslash, so a block never contains a blank line (which would split it).
 *
 * The reader is deliberately simple and strict about nesting, because the writer always
 * produces properly nested marks in one fixed layer order. Foreign Markdown that nests
 * delimiters badly degrades to literal text instead of failing.
 */
import {
  MARK_KEYS,
  OBJECT_CHAR,
  normalizeRuns,
  type InlineRef,
  type Marks,
  type Run,
  type Runs,
} from './text'

/** Outer to inner. The same order is used when closing, so the output is always well nested. */
type Layer =
  | { k: 'href'; v: string }
  | { k: 'span'; v: string } // JSON of color, bg, lang
  | { k: 'b' | 'i' | 's' | 'u' | 'sup' | 'sub' | 'code' }

const SPECIAL = /[\\`*~[\]$<>]/g

/** Escape text for use inside a Markdown line. */
export function escapeInline(text: string): string {
  return text.replace(SPECIAL, (c) => `\\${c}`)
}

/**
 * Escape a block marker at the start of a text line so it is not read as structure.
 * Every escape is a backslash before ASCII punctuation (or a space), which the reader
 * turns back into the literal character.
 */
export function escapeLineStart(line: string): string {
  if (/^ /.test(line)) return `\\ ${line.slice(1)}`
  if (/^\d{1,9}[.)]/.test(line)) return line.replace(/^(\d{1,9})([.)])/, '$1\\$2')
  if (/^(#|[-+](?:[ \t]|$)|-{3,}|=+|\|)/.test(line)) return `\\${line}`
  return line
}

function jsonForComment(value: unknown): string {
  // `--` would end an HTML comment early and `'` would end our quoted attribute.
  return JSON.stringify(value)
    .replace(/-/g, '\\u002d')
    .replace(/'/g, '\\u0027')
    .replace(/>/g, '\\u003e')
}

export function urlForLink(url: string): string {
  return /[\s()<>\\]/.test(url) || url === '' ? `<${url.replace(/[\\<>]/g, (c) => `\\${c}`)}>` : url
}

function layersFor(m: Marks | undefined): Layer[] {
  const out: Layer[] = []
  if (!m) return out
  if (m.href) out.push({ k: 'href', v: m.href })
  const span: Record<string, string> = {}
  if (m.color) span.color = m.color
  if (m.bg) span.bg = m.bg
  if (m.lang) span.lang = m.lang
  if (Object.keys(span).length > 0) out.push({ k: 'span', v: JSON.stringify(span) })
  if (m.b) out.push({ k: 'b' })
  if (m.i) out.push({ k: 'i' })
  if (m.s) out.push({ k: 's' })
  if (m.u) out.push({ k: 'u' })
  if (m.sup) out.push({ k: 'sup' })
  if (m.sub) out.push({ k: 'sub' })
  if (m.code) out.push({ k: 'code' })
  return out
}

function sameLayer(a: Layer, b: Layer): boolean {
  return a.k === b.k && ('v' in a ? 'v' in b && a.v === b.v : true)
}

function openOf(l: Layer): string {
  switch (l.k) {
    case 'href':
      return '['
    case 'span':
      return `<span data-lh='${l.v.replace(/'/g, '\\u0027')}'>`
    case 'b':
      return '**'
    case 'i':
      return '*'
    case 's':
      return '~~'
    case 'u':
      return '<u>'
    case 'sup':
      return '<sup>'
    case 'sub':
      return '<sub>'
    case 'code':
      return ''
  }
}

function closeOf(l: Layer): string {
  switch (l.k) {
    case 'href':
      return `](${urlForLink(l.v)})`
    case 'span':
      return '</span>'
    case 'b':
      return '**'
    case 'i':
      return '*'
    case 's':
      return '~~'
    case 'u':
      return '</u>'
    case 'sup':
      return '</sup>'
    case 'sub':
      return '</sub>'
    case 'code':
      return ''
  }
}

function codeSpan(text: string): string {
  // Fence longer than any backtick run inside; pad with a space when the content starts or ends with a backtick or space.
  const runs = text.match(/`+/g) ?? []
  const fence = '`'.repeat(Math.max(0, ...runs.map((r) => r.length)) + 1)
  const pad = /^[` ]|[` ]$/.test(text) && /[^ ]/.test(text) ? ' ' : ''
  return `${fence}${pad}${text}${pad}${fence}`
}

/** A fragment that is `^` plus exactly 26 Crockford base32 characters is a block id; anything else is heading text. */
const BLOCK_ID_TOKEN = /^\^[0-9A-HJKMNP-TV-Z]{26}$/i

/** The `Page#Heading` or `Page#^anchor` target text of a page ref, or null when it has characters a wikilink cannot carry. */
export function wikilinkTarget(ref: {
  title?: string
  heading?: string
  blockId?: string
  alias?: string
}): string | null {
  const title = ref.title ?? ''
  // An empty title is the same-page form and needs a fragment.
  if (!title && !ref.heading && !ref.blockId) return null
  if (title.includes('#') || title.startsWith('^')) return null
  if (/[|\]\[\\\n]/.test(title + (ref.alias ?? '') + (ref.heading ?? ''))) return null
  if (ref.heading && ref.blockId) return null
  if (ref.heading) return `${title}#${ref.heading}`
  if (ref.blockId) return `${title}#^${ref.blockId}`
  return title
}

function refToMarkdown(ref: InlineRef): string {
  if (ref.kind === 'page' && !ref.pageId) {
    const target = wikilinkTarget(ref)
    if (target !== null) {
      const body = ref.alias ? `${target}|${ref.alias}` : target
      return ref.embed ? `![[${body}]]` : `[[${body}]]`
    }
  }
  if (
    ref.kind === 'equation' &&
    ref.tex.length > 0 &&
    !/[$\n]/.test(ref.tex) &&
    ref.tex === ref.tex.trim()
  ) {
    return `$${ref.tex}$`
  }
  return `<!--lh:ref ${jsonForComment(ref)}-->`
}

/** Write runs as one Markdown string. Line breaks become `\` plus newline; callers prefix each line as needed. */
export function runsToMarkdown(runs: readonly Run[]): string {
  let out = ''
  let stack: Layer[] = []
  const closeDownTo = (n: number) => {
    while (stack.length > n) out += closeOf(stack.pop() as Layer)
  }
  for (const run of normalizeRuns(runs)) {
    const want = layersFor(run.m)
    // Keep the longest shared prefix open, close the rest, open what is missing.
    let keep = 0
    while (keep < stack.length && keep < want.length && sameLayer(stack[keep], want[keep])) keep++
    // A code span cannot hold other layers inside it, so it always closes with its run.
    if (stack.some((l) => l.k === 'code'))
      keep = Math.min(
        keep,
        stack.findIndex((l) => l.k === 'code'),
      )
    closeDownTo(keep)
    for (const l of want.slice(keep)) {
      out += openOf(l)
      stack.push(l)
    }
    if (run.ref) {
      out += refToMarkdown(run.ref)
    } else if (stack.length > 0 && stack[stack.length - 1].k === 'code') {
      out += codeSpan(run.t)
    } else {
      out += escapeInline(run.t)
    }
    stack = stack.slice()
  }
  closeDownTo(0)
  return out
}

/** Lines of a block's text, ready to be prefixed: hard breaks and empty lines are encoded, block markers escaped. */
export function textToMarkdownLines(runs: readonly Run[]): string[] {
  const md = runsToMarkdown(runs)
  // Split on the real newlines inside the text (escaped in code spans too, which can hold them).
  const raw = md.split('\n')
  return raw.map((line, i) => {
    const escaped = escapeLineStart(line)
    return i < raw.length - 1 ? `${escaped}\\` : escaped
  })
}

// ─── Reader ─────────────────────────────────────────────────────────────────

interface Open {
  layer: Layer
  /** Index in `out` where this layer's content starts (for the link and unclosed fallbacks). */
  from: number
}

const PUNCT = /[!-/:-@[-`{-~]/

function marksFromStack(stack: readonly Open[]): Marks | undefined {
  const m: Record<string, unknown> = {}
  for (const { layer } of stack) {
    if (layer.k === 'href') m.href = layer.v
    else if (layer.k === 'span') {
      try {
        const v = JSON.parse(layer.v) as Record<string, unknown>
        for (const key of ['color', 'bg', 'lang']) if (typeof v[key] === 'string') m[key] = v[key]
      } catch {
        // ignore a malformed span
      }
    } else m[layer.k] = true
  }
  return Object.keys(m).length > 0 ? (m as Marks) : undefined
}

export function parseDestination(src: string, at: number): { url: string; end: number } | null {
  // at points just after "(". Either <...> with escapes, or a run without spaces or parens.
  let i = at
  let url = ''
  if (src[i] === '<') {
    i++
    while (i < src.length && src[i] !== '>') {
      if (src[i] === '\\' && i + 1 < src.length) {
        url += src[i + 1]
        i += 2
      } else {
        url += src[i++]
      }
    }
    if (src[i] !== '>') return null
    i++
  } else {
    while (i < src.length && src[i] !== ')' && !/\s/.test(src[i])) {
      if (src[i] === '\\' && i + 1 < src.length && PUNCT.test(src[i + 1])) {
        url += src[i + 1]
        i += 2
      } else {
        url += src[i++]
      }
    }
  }
  if (src[i] !== ')') return null
  return { url, end: i + 1 }
}

/** Parse inline Markdown into normalized runs. Never throws. */
export function markdownToRuns(src: string): Runs {
  const out: Run[] = []
  const stack: Open[] = []
  let buf = ''
  const flush = () => {
    if (buf.length > 0) {
      out.push({ t: buf, m: marksFromStack(stack) })
      buf = ''
    }
  }
  const push = (run: Run) => {
    flush()
    out.push({ ...run, m: run.m ?? marksFromStack(stack) })
  }
  const top = () => (stack.length > 0 ? stack[stack.length - 1] : undefined)
  const closeTop = (k: Layer['k']): boolean => {
    const t = top()
    if (t && t.layer.k === k) {
      flush()
      stack.pop()
      return true
    }
    return false
  }
  let i = 0
  while (i < src.length) {
    const c = src[i]
    // Escapes and hard breaks.
    if (c === '\\') {
      const n = src[i + 1]
      if (n === '\n') {
        buf += '\n'
        i += 2
        continue
      }
      if (n !== undefined && (PUNCT.test(n) || n === ' ')) {
        buf += n
        i += 2
        continue
      }
      buf += c
      i += 1
      continue
    }
    // Code span: a run of N backticks closed by the next run of exactly N.
    if (c === '`') {
      let n = 0
      while (src[i + n] === '`') n++
      let j = i + n
      let close = -1
      while (j < src.length) {
        if (src[j] === '`') {
          let m = 0
          while (src[j + m] === '`') m++
          if (m === n) {
            close = j
            break
          }
          j += m
        } else j++
      }
      if (close >= 0) {
        let body = src.slice(i + n, close)
        if (body.length >= 2 && body.startsWith(' ') && body.endsWith(' ') && /[^ ]/.test(body))
          body = body.slice(1, -1)
        flush()
        out.push({ t: body, m: { ...marksFromStack(stack), code: true } })
        i = close + n
        continue
      }
      buf += src.slice(i, i + n)
      i += n
      continue
    }
    // Comment carrier for an inline object.
    if (src.startsWith('<!--lh:ref ', i)) {
      const end = src.indexOf('-->', i)
      if (end >= 0) {
        try {
          const ref = JSON.parse(src.slice(i + '<!--lh:ref '.length, end)) as InlineRef
          if (
            ref &&
            typeof ref === 'object' &&
            typeof (ref as { kind?: unknown }).kind === 'string'
          ) {
            push({ t: OBJECT_CHAR, ref })
            i = end + 3
            continue
          }
        } catch {
          // fall through to literal text
        }
      }
    }
    // Wikilink or embed: [[Page]], [[Page|alias]], [[Page#Heading]], [[Page#^anchor]], ![[Page]].
    const embedLink = c === '!' && src[i + 1] === '[' && src[i + 2] === '['
    if ((c === '[' && src[i + 1] === '[') || embedLink) {
      const open = embedLink ? i + 3 : i + 2
      const end = src.indexOf(']]', open)
      if (end > open && !src.slice(open, end).includes('\n')) {
        const inner = src.slice(open, end)
        const bar = inner.indexOf('|')
        const target = bar >= 0 ? inner.slice(0, bar) : inner
        const alias = bar >= 0 ? inner.slice(bar + 1) : undefined
        const hash = target.indexOf('#')
        const title = hash >= 0 ? target.slice(0, hash) : target
        const frag = hash >= 0 ? target.slice(hash + 1) : ''
        const ref: InlineRef = { kind: 'page', title }
        if (BLOCK_ID_TOKEN.test(frag)) ref.blockId = frag.slice(1).toUpperCase()
        else if (frag) ref.heading = frag
        if (alias !== undefined && alias !== '') ref.alias = alias
        if (embedLink) ref.embed = true
        push({ t: OBJECT_CHAR, ref })
        i = end + 2
        continue
      }
    }
    // Link: [text](dest). The text is parsed recursively so marks inside survive.
    if (c === '[') {
      let depth = 1
      let j = i + 1
      while (j < src.length && depth > 0) {
        if (src[j] === '\\') j += 2
        else {
          if (src[j] === '[') depth++
          else if (src[j] === ']') depth--
          j++
        }
      }
      if (depth === 0 && src[j] === '(') {
        const dest = parseDestination(src, j + 1)
        if (dest) {
          const inner = src.slice(i + 1, j - 1)
          flush()
          const base = marksFromStack(stack)
          for (const r of markdownToRuns(inner)) {
            out.push({ ...r, m: { ...base, ...r.m, href: dest.url } })
          }
          i = dest.end
          continue
        }
      }
      buf += c
      i += 1
      continue
    }
    // Inline equation: $tex$ (the writer escapes every literal dollar).
    if (c === '$') {
      let j = i + 1
      while (j < src.length && src[j] !== '$') j++
      if (j < src.length && j > i + 1) {
        push({ t: OBJECT_CHAR, ref: { kind: 'equation', tex: src.slice(i + 1, j) } })
        i = j + 1
        continue
      }
      buf += c
      i += 1
      continue
    }
    // Emphasis delimiters. Closing is decided by the open stack so nesting stays strict.
    if (c === '*') {
      let n = 0
      while (src[i + n] === '*') n++
      let used = 0
      while (used < n) {
        const left = n - used
        const t = top()
        if (t?.layer.k === 'i' && closeTop('i')) used += 1
        else if (t?.layer.k === 'b' && left >= 2 && closeTop('b')) used += 2
        else if (left >= 2 && !stack.some((o) => o.layer.k === 'b')) {
          flush()
          stack.push({ layer: { k: 'b' }, from: out.length })
          used += 2
        } else if (!stack.some((o) => o.layer.k === 'i')) {
          flush()
          stack.push({ layer: { k: 'i' }, from: out.length })
          used += 1
        } else {
          buf += '*'
          used += 1
        }
      }
      i += n
      continue
    }
    if (c === '~' && src[i + 1] === '~') {
      if (!closeTop('s')) {
        flush()
        stack.push({ layer: { k: 's' }, from: out.length })
      }
      i += 2
      continue
    }
    if (c === '<') {
      const tag = /^<(\/?)(u|sup|sub)>/.exec(src.slice(i, i + 7))
      if (tag) {
        const k = tag[2] as 'u' | 'sup' | 'sub'
        if (tag[1] === '/') closeTop(k)
        else {
          flush()
          stack.push({ layer: { k }, from: out.length })
        }
        i += tag[0].length
        continue
      }
      if (src.startsWith("<span data-lh='", i)) {
        const end = src.indexOf("'>", i + 15)
        if (end > 0) {
          flush()
          stack.push({ layer: { k: 'span', v: src.slice(i + 15, end) }, from: out.length })
          i = end + 2
          continue
        }
      }
      if (src.startsWith('</span>', i)) {
        closeTop('span')
        i += 7
        continue
      }
    }
    buf += c
    i += 1
  }
  flush()
  return normalizeRuns(out)
}

/** Every mark key, re-exported so tests and the block walker can enumerate what Markdown carries. */
export { MARK_KEYS }
