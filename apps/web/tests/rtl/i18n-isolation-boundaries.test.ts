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

/** `href={t(...)}`, `src={t(...)}`, `action={t(...)}`, `formAction={t(...)}`. */
const ATTRIBUTE_CALL = /(?:href|src|action|formAction)=\{[^}]*\bt\(/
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
})
