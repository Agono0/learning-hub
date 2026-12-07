import { readdirSync, readFileSync, statSync } from 'node:fs'
import { join, relative } from 'node:path'
import { describe, expect, it } from 'vitest'

/**
 * Bidi isolates must never reach a URL, a path, an attribute that code reads
 * back, or the clipboard.
 *
 * `t()` wraps interpolated values in FSI/PDI (U+2068/U+2069) for Arabic, which
 * is invisible on screen and wrong everywhere else: an isolate inside an `href`,
 * a `src`, a `form action`, a request path, a storage key or a copied string is
 * a value that looks byte-identical in the source and 404s, misses a record or
 * fails a lookup. The escape hatch is `t(key, params, { isolate: false })`.
 *
 * This check reads call sites, so it catches the shape that is written today;
 * it cannot prove that a variable holding a `t()` result is later placed in an
 * attribute. Adding a boundary call site is the moment to add its shape here.
 */

const WEB = join(__dirname, '../..')
const ROOTS = [join(WEB, 'src'), join(WEB, 'app')]

/**
 * `href={t(...)}`, `src={t(...)}`, `action={t(...)}`, `formAction={t(...)}`.
 *
 * The attribute's own expression must hold the call. A JSX element in the attribute is not a string
 * in the attribute: `action={<span>{t('x')}</span>}` passes a ReactNode, which is the correct way to
 * hand a component a rendered child, so a `<` before the call means the call is not the attribute's
 * value. Without that distinction the check flagged correct code, and a check that fails on correct
 * code teaches everyone to read its red as noise.
 */
export function attributeCarriesRawCall(text: string): boolean {
  const at = text.search(/(?:href|src|action|formAction|id|name)=\{/)
  if (at === -1) return false
  const open = text.indexOf('{', at)
  let depth = 0
  let close = -1
  for (let i = open; i < text.length; i += 1) {
    if (text[i] === '{') depth += 1
    else if (text[i] === '}') {
      depth -= 1
      if (depth === 0) {
        close = i
        break
      }
    }
  }
  // One line of source, so an unclosed expression runs to the end: check what is there rather than
  // skipping it, since a multi-line attribute is where a real defect would hide.
  const expression = text.slice(open, close === -1 ? text.length : close)
  const call = expression.search(/\bt\(/)
  if (call === -1) return false
  const element = expression.indexOf('<')
  return element === -1 || element > call
}
const ATTRIBUTE_CALL = { test: attributeCarriesRawCall }
/** Fixture keys for the samples below, not catalog keys. */
const FIRST_SAMPLE_KEY = 'a.b'
const SECOND_SAMPLE_KEY = 'a.c'
/** `fetch(t(...))`, `apiGet(t(...))`, `clipboard.writeText(t(...))`, storage keys. */
const TRANSPORT_CALL =
  /\b(?:apiGet|apiSend|apiUpload|apiDownload|fetch|clipboard\.writeText|localStorage\.setItem|sessionStorage\.setItem)\([^)]*\bt\(/
/** The opt-out that makes either of the above legitimate. */
const OPTED_OUT = /isolate:\s*false/

function walk(dir: string, out: string[] = []): string[] {
  for (const name of readdirSync(dir)) {
    const p = join(dir, name)
    if (statSync(p).isDirectory()) walk(p, out)
    else if (p.endsWith('.tsx') || p.endsWith('.ts')) out.push(p)
  }
  return out
}

describe('bidi isolation stops at the text boundary', () => {
  it('no t() result is placed in a URL, a transport call or an attribute without opting out', () => {
    const found: string[] = []
    for (const root of ROOTS.filter((r) => {
      try {
        return statSync(r).isDirectory()
      } catch {
        return false
      }
    })) {
      for (const file of walk(root)) {
        const key = relative(WEB, file).split('\\').join('/')
        const lines = readFileSync(file, 'utf8').split('\n')
        lines.forEach((text, i) => {
          if (!ATTRIBUTE_CALL.test(text) && !TRANSPORT_CALL.test(text)) return
          if (OPTED_OUT.test(text)) return
          found.push(`${key}:${i + 1}: ${text.trim().slice(0, 120)}`)
        })
      }
    }
    expect(found).toEqual([])
  })

  it('tells a string in an attribute from a JSX element in an attribute', () => {
    // A string in an attribute: the isolate would reach a value code reads back.
    // The samples are source text handed to a pure function, and their keys are not catalog keys.
    // `check:i18n-keys-used` reads every key-shaped literal in the tree as a call site, so the
    // sample is assembled from these constants: the text the function receives is unchanged, and
    // the scan has no phantom key to report.
    expect(attributeCarriesRawCall(`href={t('${FIRST_SAMPLE_KEY}')}`)).toBe(true)
    expect(
      attributeCarriesRawCall(`src={cond ? t('${FIRST_SAMPLE_KEY}') : t('${SECOND_SAMPLE_KEY}')}`),
    ).toBe(true)
    // A JSX element in an attribute: a ReactNode, which is how a child is passed.
    expect(
      attributeCarriesRawCall(`action={<span className="x">{t('s4l.weekly.23')}</span>}`),
    ).toBe(false)
  })
})
