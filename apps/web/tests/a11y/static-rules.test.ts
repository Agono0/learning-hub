import { readdirSync, readFileSync, statSync } from 'node:fs'
import { join } from 'node:path'
import { describe, expect, it } from 'vitest'
import { A11Y_RULES, KNOWN_EXCEPTIONS, MAX_KNOWN_EXCEPTIONS } from '../../src/lib/a11y-rules'

const ROOTS = [join(__dirname, '../../src'), join(__dirname, '../../app')]

function walk(dir: string, out: string[] = []): string[] {
  for (const name of readdirSync(dir)) {
    const p = join(dir, name)
    if (statSync(p).isDirectory()) walk(p, out)
    else if (p.endsWith('.tsx')) out.push(p)
  }
  return out
}

const rule = (id: string) => A11Y_RULES.find((r) => r.id === id)!

describe('static accessibility rules (spec 22/06 REL-701)', () => {
  it('each rule fails on a fixture and names the line', () => {
    expect(rule('img-alt').check('<div>\n<img src="a.png" />\n</div>')).toEqual([2])
    expect(rule('img-alt').check('<img src="a.png" alt="" />')).toEqual([])
    expect(rule('img-alt').check('<img\n  src={x}\n  alt={t}\n/>')).toEqual([])
    expect(rule('no-positive-tabindex').check('<a tabIndex={2}>x</a>')).toEqual([1])
    expect(rule('no-positive-tabindex').check('<a tabIndex={-1} /><b tabIndex={0} />')).toEqual([])
  })

  it('the rule ids are unique and the exception list is capped, dated and reasoned', () => {
    expect(new Set(A11Y_RULES.map((r) => r.id)).size).toBe(A11Y_RULES.length)
    expect(KNOWN_EXCEPTIONS.length).toBeLessThanOrEqual(MAX_KNOWN_EXCEPTIONS)
    for (const e of KNOWN_EXCEPTIONS) {
      expect(e.reason.length).toBeGreaterThan(5)
      expect(e.since).toMatch(/^\d{4}-\d{2}-\d{2}$/)
    }
  })

  it('the app source passes every rule, and the run checked files', () => {
    const files = ROOTS.flatMap((r) => walk(r))
    expect(files.length).toBeGreaterThan(50)
    const failures: string[] = []
    for (const file of files) {
      const source = readFileSync(file, 'utf8')
      for (const r of A11Y_RULES) {
        if (KNOWN_EXCEPTIONS.some((e) => e.rule === r.id && file.endsWith(e.file))) continue
        for (const line of r.check(source))
          failures.push(`${r.id} ${file.split('/apps/web/')[1]}:${line}`)
      }
    }
    expect(failures).toEqual([])
  })
})
