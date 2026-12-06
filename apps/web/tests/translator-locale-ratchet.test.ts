/**
 * A component that translates into the wrong language.
 *
 * The mounted-copy guard looks for typed copy. It cannot see a component that has a translator and
 * hands it the wrong locale, which is how five /online panels showed English to an Arabic reader
 * (#2884). Two patterns do it:
 *   default   `locale = 'en'` in a signature, so a caller that omits the prop forces English
 *   literal   `useAppTranslator('en')`, so no prop and no stored language can change it
 * This is a ratchet. `scripts/locale-literal-baseline.json` holds the sites that exist today, per
 * file and pattern. A count above the baseline fails. The baseline is debt, not approval: lower it
 * in the PR that fixes a site.
 *
 * Blind spot, on purpose: it reads text. It does not know whether a caller passes a locale, so it
 * cannot tell a live site from a latent one, and it does not look at `createAppTranslator('en')`
 * parameter defaults or a locale held in a variable. It does not prove a page renders in Arabic.
 */
import { readFileSync, readdirSync, statSync } from 'node:fs'
import { join, relative } from 'node:path'
import { describe, expect, it } from 'vitest'

const web = join(__dirname, '..')
const repo = join(web, '..', '..')

const PATTERNS = {
  default: /\blocale\s*(?::\s*[^=,}]+)?=\s*['"]en['"]/g,
  literal: /useAppTranslator\(\s*['"][a-z-]+['"]/g,
} as const

function walk(dir: string, out: string[] = []): string[] {
  for (const name of readdirSync(dir)) {
    if (name === 'node_modules' || name === '.next') continue
    const full = join(dir, name)
    if (statSync(full).isDirectory()) walk(full, out)
    else if (/\.tsx?$/.test(name) && !/\.test\./.test(name)) out.push(full)
  }
  return out
}

export function scan(): Record<string, Record<string, number>> {
  const found: Record<string, Record<string, number>> = {}
  for (const root of ['src', 'app']) {
    for (const file of walk(join(web, root))) {
      const text = readFileSync(file, 'utf8')
      for (const [kind, re] of Object.entries(PATTERNS)) {
        const n = (text.match(re) ?? []).length
        if (n) (found[relative(web, file)] ??= {})[kind] = n
      }
    }
  }
  return found
}

const baseline: Record<string, Record<string, number>> = JSON.parse(
  readFileSync(join(repo, 'scripts', 'locale-literal-baseline.json'), 'utf8'),
)

describe('translator locale ratchet', () => {
  const found = scan()

  it('has no new default or literal locale outside the baseline', () => {
    const grown: string[] = []
    for (const [file, kinds] of Object.entries(found)) {
      for (const [kind, n] of Object.entries(kinds)) {
        const allowed = baseline[file]?.[kind] ?? 0
        if (n > allowed) grown.push(`${file} ${kind} ${n} > ${allowed}`)
      }
    }
    expect(grown).toEqual([])
  })

  it('has no baseline entry for a file that is gone', () => {
    const gone = Object.keys(baseline).filter((file) => {
      try {
        statSync(join(web, file))
        return false
      } catch {
        return true
      }
    })
    expect(gone).toEqual([])
  })

  it('catches both patterns', () => {
    const sample = "function A({ locale = 'en' }) {}\nconst t = useAppTranslator('en')"
    expect(sample.match(PATTERNS.default)).toHaveLength(1)
    expect(sample.match(PATTERNS.literal)).toHaveLength(1)
  })
})
