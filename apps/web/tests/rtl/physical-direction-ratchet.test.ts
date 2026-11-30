import { readdirSync, readFileSync, statSync } from 'node:fs'
import { join } from 'node:path'
import { describe, expect, it } from 'vitest'
import { countPhysicalDirection } from '../../src/lib/rtl-rules'

/**
 * Ratchet (spec 22/06 REL-706): the number of physical-direction classes may only
 * go down. New code uses logical classes (ms-, me-, ps-, pe-, text-start...).
 * When you convert some, lower BASELINE to the new count in the same change.
 */
const BASELINE = 639

const ROOTS = [join(__dirname, '../../src'), join(__dirname, '../../app')]

function walk(dir: string, out: string[] = []): string[] {
  for (const name of readdirSync(dir)) {
    const p = join(dir, name)
    if (statSync(p).isDirectory()) walk(p, out)
    else if (p.endsWith('.tsx')) out.push(p)
  }
  return out
}

describe('physical direction ratchet (spec 22/06 REL-706)', () => {
  it('counts physical classes and ignores logical ones', () => {
    expect(
      countPhysicalDirection('className="ml-2 pr-4 text-left left-0 rounded-l-lg border-r"'),
    ).toBe(6)
    expect(
      countPhysicalDirection('className="ms-2 pe-4 text-start start-0 rounded-s-lg border-e"'),
    ).toBe(0)
    expect(countPhysicalDirection('className="mx-2 px-4 -mr-1 shadow-left"')).toBe(1)
  })

  it('does not grow past the baseline', () => {
    const total = ROOTS.flatMap((r) => walk(r)).reduce(
      (n, f) => n + countPhysicalDirection(readFileSync(f, 'utf8')),
      0,
    )
    expect(
      total,
      `physical-direction classes: ${total}, baseline ${BASELINE}. Use ms-/me-/ps-/pe-.`,
    ).toBeLessThanOrEqual(BASELINE)
  })
})
