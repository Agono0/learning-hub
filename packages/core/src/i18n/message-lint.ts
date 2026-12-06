/**
 * Learning HUB: save-time checks for catalog messages (FMT-004). It adds the
 * rules `validateMessage` does not cover: an unknown argument type, MF2 syntax
 * in an MF1 message, an ambiguous apostrophe, and plural categories the target
 * locale needs. Plain syntax and a missing `other` still come from
 * `validateMessage`, so there is one source for those.
 */
import { validateMessage } from './plural'

export interface MessageIssue {
  severity: 'error' | 'warning'
  rule: 'syntax' | 'argument-type' | 'mf2' | 'apostrophe' | 'plural-category' | 'hash'
  message: string
}

const KNOWN_TYPES = ['plural', 'select', 'selectordinal', 'number', 'date', 'time']

/**
 * An apostrophe before a syntax character. Reported because the renderer does not implement ICU
 * quoting: the apostrophe is printed literally and the character after it is still treated as
 * syntax, so `'#'` in a plural case comes out as an apostrophe around the count. Keep a literal
 * hash out of a plural case instead of escaping it.
 */
function apostropheIssues(template: string): MessageIssue[] {
  const out: MessageIssue[] = []
  for (let i = 0; i < template.length; i += 1) {
    if (template[i] !== "'") continue
    const next = template[i + 1]
    if (next === "'") {
      i += 1
      continue
    }
    if (next === '{' || next === '}' || next === '#') {
      out.push({
        severity: 'warning',
        rule: 'apostrophe',
        message: `apostrophe at ${i} starts quoting before "${next}"; double it to print an apostrophe`,
      })
    }
  }
  return out
}

/** Categories a locale needs, from its CLDR plural rules. */
export function requiredCategories(locale: string): string[] {
  try {
    return new Intl.PluralRules(locale).resolvedOptions().pluralCategories as string[]
  } catch {
    return ['one', 'other']
  }
}

/** Every plural block's case selectors, found by a shallow scan. */
function pluralBlocks(template: string): { name: string; selectors: string[] }[] {
  const out: { name: string; selectors: string[] }[] = []
  const head = /\{\s*(\w+)\s*,\s*plural\s*,/g
  let m: RegExpExecArray | null
  while ((m = head.exec(template)) !== null) {
    let depth = 1
    let i = m.index + m[0].length
    const start = i
    for (; i < template.length && depth > 0; i += 1) {
      if (template[i] === '{') depth += 1
      else if (template[i] === '}') depth -= 1
    }
    const body = template.slice(start, i - 1)
    const selectors: string[] = []
    let d = 0
    let word = ''
    let last = ''
    for (const ch of body) {
      if (ch === '{') {
        if (d === 0 && (word || last)) selectors.push(word || last)
        d += 1
        word = ''
        last = ''
      } else if (ch === '}') d -= 1
      else if (d === 0) {
        if (/\s/.test(ch)) {
          if (word) last = word
          word = ''
        } else word += ch
      }
    }
    out.push({ name: m[1]!, selectors })
  }
  return out
}

/**
 * A `#` inside a plural case is the count. A `#` that begins a placeholder (`#{tag}`) is a literal
 * hash, and the renderer substitutes it with the count unless it is caught here - the tag becomes a
 * number and nothing else fails. Found by walking each plural block's body.
 */
function literalHashIssues(template: string): MessageIssue[] {
  const out: MessageIssue[] = []
  const head = /\{\s*(\w+)\s*,\s*(?:plural|selectordinal)\s*,/g
  let m: RegExpExecArray | null
  while ((m = head.exec(template)) !== null) {
    let depth = 1
    let i = m.index + m[0].length
    const start = i
    for (; i < template.length && depth > 0; i += 1) {
      if (template[i] === '{') depth += 1
      else if (template[i] === '}') depth -= 1
    }
    const body = template.slice(start, i - 1)
    if (/#\{/.test(body)) {
      out.push({
        severity: 'error',
        rule: 'hash',
        message: `a literal # before a placeholder inside the ${m[1]} plural block is replaced with the count; move the hash outside the block`,
      })
    }
  }
  return out
}

/**
 * Lints one message for a locale. An empty list means it can ship. Errors block
 * the save and fail CI; warnings are shown to the author.
 */
export function lintMessage(locale: string, template: string): MessageIssue[] {
  const issues: MessageIssue[] = []
  if (/\{\{|\.match\b|\{\s*\$\w+/.test(template)) {
    issues.push({
      severity: 'error',
      rule: 'mf2',
      message: 'MF2 syntax is not supported; write an MF1 message',
    })
    return issues
  }
  const typed = /\{\s*\w+\s*,\s*([A-Za-z]+)/g
  let m: RegExpExecArray | null
  while ((m = typed.exec(template)) !== null) {
    if (!KNOWN_TYPES.includes(m[1]!)) {
      issues.push({
        severity: 'error',
        rule: 'argument-type',
        message: `unknown argument type "${m[1]}"`,
      })
    }
  }
  if (issues.length > 0) return issues
  for (const problem of validateMessage(locale, template)) {
    issues.push({ severity: 'error', rule: 'syntax', message: problem })
  }
  issues.push(...apostropheIssues(template))
  issues.push(...literalHashIssues(template))
  const needed = requiredCategories(locale)
  for (const block of pluralBlocks(template)) {
    for (const category of needed) {
      if (
        !block.selectors.includes(category) &&
        !issues.some((i) => i.message === `plural ${block.name} is missing ${category}`)
      ) {
        issues.push({
          severity: 'warning',
          rule: 'plural-category',
          message: `plural ${block.name} has no ${category}; ${locale} uses it, so it falls back to other`,
        })
      }
    }
  }
  return issues
}

/** Messages that block a build: the CI check fails on any of these. */
export function blockingIssues(issues: readonly MessageIssue[]): MessageIssue[] {
  return issues.filter((i) => i.severity === 'error')
}
