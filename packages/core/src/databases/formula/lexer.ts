/**
 * Lexer for the database formula language (DBS-060.1).
 *
 * The lexer never throws a plain Error: it raises `FormulaSyntaxError`, which
 * `parseFormula` converts into a positioned `FormulaError`. That keeps the
 * public parser contract "returns errors, never throws" (DBS-060 acceptance).
 *
 * Phone and word-processor input is normalised here: Arabic-Indic digits
 * (٠-٩), Eastern Arabic digits (۰-۹) and the Arabic decimal separator (٫) become
 * ASCII digits, and curly quotes become straight quotes (DBS-060, DBS-060.4).
 */
import type { Position } from './types'

export type TokenKind =
  'number' | 'string' | 'identifier' | 'keyword' | 'operator' | 'punct' | 'eof'

export interface Token {
  kind: TokenKind
  /** Source text of the token, exactly as written. */
  text: string
  /** Decoded value for numbers and strings. */
  value?: number | string
  start: number
  end: number
  at: Position
}

export const KEYWORDS = new Set(['and', 'or', 'not', 'true', 'false', 'null'])

const OPERATORS = ['==', '!=', '<=', '>=', '=>', '+', '-', '*', '/', '%', '^', '<', '>']
const PUNCT = ['(', ')', '[', ']', ',', '.']

const ARABIC_DIGITS = '٠١٢٣٤٥٦٧٨٩'
const EASTERN_ARABIC_DIGITS = '۰۱۲۳۴۵۶۷۸۹'
const ARABIC_DECIMAL = '\u066b'
const ARABIC_THOUSANDS = '\u066c'

export class FormulaSyntaxError extends Error {
  constructor(
    message: string,
    readonly at: Position,
  ) {
    super(message)
    this.name = 'FormulaSyntaxError'
  }
}

/** Maps Arabic-Indic and Eastern Arabic digits to ASCII. */
export function normalizeDigits(text: string): string {
  let out = ''
  for (const ch of text) {
    const arabic = ARABIC_DIGITS.indexOf(ch)
    if (arabic >= 0) {
      out += String(arabic)
      continue
    }
    const eastern = EASTERN_ARABIC_DIGITS.indexOf(ch)
    if (eastern >= 0) {
      out += String(eastern)
      continue
    }
    if (ch === ARABIC_DECIMAL) {
      out += '.'
      continue
    }
    if (ch === ARABIC_THOUSANDS) continue
    out += ch
  }
  return out
}

const CURLY_QUOTES: Record<string, string> = {
  '\u201c': '"',
  '\u201d': '"',
  '\u2018': "'",
  '\u2019': "'",
  '\u00ab': '"',
  '\u00bb': '"',
}

/** Turns curly quotes into straight ones so both parse the same way. */
export function normalizeQuotes(text: string): string {
  let out = ''
  for (const ch of text) out += CURLY_QUOTES[ch] ?? ch
  return out
}

const IDENT_START = /[\p{L}_]/u
const IDENT_PART = /[\p{L}\p{N}_]/u

function isDigit(ch: string): boolean {
  return (
    (ch >= '0' && ch <= '9') || ARABIC_DIGITS.includes(ch) || EASTERN_ARABIC_DIGITS.includes(ch)
  )
}

export function tokenize(source: string): Token[] {
  const src = normalizeQuotes(source)
  const tokens: Token[] = []
  let index = 0
  let line = 1
  let column = 1

  const position = (): Position => ({ line, column, index })

  const advance = (ch: string) => {
    index += ch.length
    if (ch === '\n') {
      line += 1
      column = 1
    } else {
      column += 1
    }
  }

  while (index < src.length) {
    const ch = src[index] as string

    if (ch === '\n' || ch === ' ' || ch === '\t' || ch === '\r' || ch === '\u00a0') {
      advance(ch)
      continue
    }

    // Comments: // to end of line, /* ... */ with no nesting.
    if (ch === '/' && src[index + 1] === '/') {
      while (index < src.length && src[index] !== '\n') advance(src[index] as string)
      continue
    }
    if (ch === '/' && src[index + 1] === '*') {
      const start = position()
      advance('/')
      advance('*')
      let closed = false
      while (index < src.length) {
        if (src[index] === '*' && src[index + 1] === '/') {
          advance('*')
          advance('/')
          closed = true
          break
        }
        advance(src[index] as string)
      }
      if (!closed) throw new FormulaSyntaxError('Unterminated comment', start)
      continue
    }

    if (isDigit(ch)) {
      const at = position()
      const start = index
      let raw = ''
      while (index < src.length && isDigit(src[index] as string)) {
        raw += src[index]
        advance(src[index] as string)
      }
      if (src[index] === '.' || src[index] === ARABIC_DECIMAL) {
        raw += src[index]
        advance(src[index] as string)
        while (index < src.length && isDigit(src[index] as string)) {
          raw += src[index]
          advance(src[index] as string)
        }
      }
      const normalized = normalizeDigits(raw)
      if (!/^\d+(?:\.\d+)?$/.test(normalized)) {
        throw new FormulaSyntaxError('Malformed number', at)
      }
      tokens.push({
        kind: 'number',
        text: src.slice(start, index),
        value: Number(normalized),
        start,
        end: index,
        at,
      })
      continue
    }

    if (ch === '"' || ch === "'") {
      const at = position()
      const start = index
      const quote = ch
      advance(ch)
      let value = ''
      let closed = false
      while (index < src.length) {
        const c = src[index] as string
        if (c === '\\') {
          const next = src[index + 1] as string | undefined
          if (next === undefined) throw new FormulaSyntaxError('Unterminated string', at)
          // Only the escapes that mean something are decoded; anything else keeps
          // its backslash so regular expressions survive unchanged.
          const decoded =
            next === 'n'
              ? '\n'
              : next === 't'
                ? '\t'
                : next === 'r'
                  ? '\r'
                  : next === '\\' || next === '"' || next === "'"
                    ? next
                    : `\\${next}`
          value += decoded
          advance(c)
          advance(next)
          continue
        }
        if (c === quote) {
          advance(c)
          closed = true
          break
        }
        if (c === '\n') break
        value += c
        advance(c)
      }
      if (!closed) throw new FormulaSyntaxError('Unterminated string', at)
      tokens.push({ kind: 'string', text: src.slice(start, index), value, start, end: index, at })
      continue
    }

    if (IDENT_START.test(ch)) {
      const at = position()
      const start = index
      let name = ''
      while (index < src.length) {
        const c = src[index] as string
        if (!IDENT_PART.test(c)) break
        name += c
        advance(c)
      }
      const lower = name.toLowerCase()
      tokens.push({
        kind: KEYWORDS.has(lower) ? 'keyword' : 'identifier',
        text: src.slice(start, index),
        value: name,
        start,
        end: index,
        at,
      })
      continue
    }

    const two = src.slice(index, index + 2)
    const matched = OPERATORS.find((op) => op.length === 2 && op === two)
    if (matched) {
      const at = position()
      advance(src[index] as string)
      advance(src[index] as string)
      tokens.push({ kind: 'operator', text: matched, start: index - 2, end: index, at })
      continue
    }

    const one = OPERATORS.find((op) => op.length === 1 && op === ch)
    if (one) {
      const at = position()
      const start = index
      advance(ch)
      tokens.push({ kind: 'operator', text: one, start, end: index, at })
      continue
    }

    if (PUNCT.includes(ch)) {
      const at = position()
      const start = index
      advance(ch)
      tokens.push({ kind: 'punct', text: ch, start, end: index, at })
      continue
    }

    if (ch === '=') {
      throw new FormulaSyntaxError('Use == to compare values', position())
    }

    throw new FormulaSyntaxError(`Unexpected character ${JSON.stringify(ch)}`, position())
  }

  tokens.push({ kind: 'eof', text: '', start: index, end: index, at: position() })
  return tokens
}
