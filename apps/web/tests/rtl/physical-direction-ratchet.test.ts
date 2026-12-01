import { existsSync, readdirSync, readFileSync, statSync } from 'node:fs'
import { join, relative } from 'node:path'
import { describe, expect, it } from 'vitest'
import { countPhysicalDirection } from '../../src/lib/rtl-rules'

/**
 * Per-file ratchet (spec 22/06 REL-706): a file's count of physical-direction
 * classes may not rise, and a file not listed may have none. New code uses
 * logical classes (ms-, me-, ps-, pe-, text-start...). Per file, so an unrelated
 * branch is never broken by someone else's change. When you convert classes,
 * lower that file's number in physical-direction-baseline.json in the same change.
 */
const BASELINE: Record<string, number> = JSON.parse(
  readFileSync(join(__dirname, 'physical-direction-baseline.json'), 'utf8'),
)

const WEB = join(__dirname, '../..')
const ROOTS = [join(WEB, 'src'), join(WEB, 'app')]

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

  it('no file rises above its own baseline, and unlisted files have none', () => {
    const over: string[] = []
    for (const file of ROOTS.filter(existsSync).flatMap((r) => walk(r))) {
      const key = relative(WEB, file).split('\\').join('/')
      const n = countPhysicalDirection(readFileSync(file, 'utf8'))
      const allowed = BASELINE[key] ?? 0
      if (n > allowed)
        over.push(
          `${key}: ${n} physical classes, allowed ${allowed}. Use ms-/me-/ps-/pe-/text-start.`,
        )
    }
    expect(over).toEqual([])
  })

  it('no baseline entry holds slack, and no entry names a file that is gone', () => {
    const slack: string[] = []
    for (const [key, allowed] of Object.entries(BASELINE)) {
      const path = join(WEB, key)
      if (!existsSync(path)) {
        slack.push(`${key}: no such file. Remove the entry from physical-direction-baseline.json.`)
        continue
      }
      const n = countPhysicalDirection(readFileSync(path, 'utf8'))
      if (n < allowed)
        slack.push(
          `${key}: ${n} physical classes, baseline still allows ${allowed}. Lower the number in physical-direction-baseline.json.`,
        )
    }
    expect(slack).toEqual([])
  })
})
