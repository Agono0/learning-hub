/**
 * The raw-error class, held across every client file instead of a list of files.
 *
 * A failed load or action says a fixed sentence, never the error's own message, which can be a
 * fragment of a server error page. The two file-list tests next to this one pin the files that were
 * already cleaned; that list is exactly what let the class come back fourteen times in one night,
 * because a file nobody listed was never checked.
 *
 * This scans every .tsx under app/, src/components and src/ui for the same shapes (an error or
 * notice setter fed from `.message` or `String(x)`, a toast title or description taken from
 * `.message` or `.error`, `x instanceof Error ? x.message`). Files that still have such a line are
 * recorded with their count in raw-error-sinks.baseline.json. A file may only go DOWN from its
 * recorded count and a file not recorded may not have any, so the class cannot grow, and a cleaned
 * file is removed from the baseline by the test that tells you its count dropped.
 */
import { readdirSync, readFileSync, statSync } from 'node:fs'
import { resolve, join, relative } from 'node:path'
import { describe, expect, it } from 'vitest'

const WEB = resolve(__dirname, '../..')
const SINK =
  /(toast\([^)]*(title|description): *\w+(\.\w+)*\.(message|error)\b)|(instanceof Error \? \w+\.message)|(set\w*(Error|Notice|Message)\([^)]*(\.message|String\(\w+\)))|((title|description): *\w+\.error\b)/
const ROOTS = ['app', 'src/components', 'src/ui']

function walk(dir: string, out: string[]): string[] {
  for (const name of readdirSync(dir)) {
    const full = join(dir, name)
    if (statSync(full).isDirectory()) walk(full, out)
    else if (name.endsWith('.tsx')) out.push(full)
  }
  return out
}

function counts(): Record<string, number> {
  const found: Record<string, number> = {}
  for (const root of ROOTS) {
    for (const file of walk(join(WEB, root), [])) {
      const n = readFileSync(file, 'utf8')
        .split('\n')
        .filter((line) => SINK.test(line)).length
      if (n > 0) found[relative(WEB, file).split('\\').join('/')] = n
    }
  }
  return found
}

const baseline = JSON.parse(
  readFileSync(resolve(__dirname, 'raw-error-sinks.baseline.json'), 'utf8'),
) as Record<string, number>

describe('raw error sinks never grow', () => {
  const found = counts()

  it('no file has a raw sink beyond its recorded count (new files have none)', () => {
    const grown = Object.entries(found)
      .filter(([file, n]) => n > (baseline[file] ?? 0))
      .map(([file, n]) => `${file}: ${n} (allowed ${baseline[file] ?? 0})`)
    expect(grown).toEqual([])
  })

  it('a cleaned file is taken out of the baseline, so the allowance only shrinks', () => {
    const stale = Object.entries(baseline)
      .filter(([file, n]) => (found[file] ?? 0) < n)
      .map(([file, n]) => `${file}: recorded ${n}, now ${found[file] ?? 0}`)
    expect(stale).toEqual([])
  })
})
