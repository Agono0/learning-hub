import { readFileSync, readdirSync, statSync } from 'node:fs'
import { dirname, join, resolve } from 'node:path'
import { fileURLToPath } from 'node:url'
import { describe, expect, it } from 'vitest'

/**
 * The hairline alias is a border, and nothing paints it as ink or as a fill.
 *
 * `apps/web/app/globals.css:30` defines `--color-subtle: var(--border-subtle)` - the border
 * hairline - and it sits in the `@theme` list between `--color-secondary` and `--color-tertiary`,
 * which are text steps. So `text-subtle` reads as the next one down and is wrong twice over: it
 * resolves, so nothing errors, and it paints rgb(229,233,255) on white, 1.20:1 in light and 1.51:1
 * in dark - invisible ink rather than a compile error.
 *
 * 61 call sites name the same alias correctly as `border-subtle` (or `divide-subtle`), and a fill
 * has its own token, `--bg-subtle`, so `bg-[var(--bg-subtle)]` is right. Nothing in the tree uses
 * the ink or fill form today; this gate exists so the first person who writes one gets a red test
 * instead of a screen.
 *
 * It is its own file rather than a case in design-laws.test.ts because that file's tree walk is
 * shared with an open change (#6835) and one rule should not cost a merge conflict.
 */

const here = dirname(fileURLToPath(import.meta.url))
const WEB = resolve(here, '..')

function walk(dir: string, out: string[] = []): string[] {
  for (const name of readdirSync(dir)) {
    const p = join(dir, name)
    const st = statSync(p)
    if (st.isDirectory()) walk(p, out)
    else if (/\.tsx$/.test(name)) out.push(p)
  }
  return out
}

/** Comments are prose about the alias, not a use of it. */
const stripComments = (src: string) =>
  src.replace(/\/\*[\s\S]*?\*\//g, '').replace(/^\s*\/\/.*$/gm, '')

/**
 * The utility forms that paint the alias. The lookbehind keeps the arbitrary-property spelling out:
 * `bg-[var(--bg-subtle)]` names the property with `--` in front of it and is the correct fill.
 */
const SUBTLE_AS_INK = /(?<![-\w(])(?:text|bg|fill|stroke|decoration|caret)-subtle\b/g

export function subtleAsInk(src: string): string[] {
  return stripComments(src)
    .split('\n')
    .flatMap((line) => [...line.matchAll(SUBTLE_AS_INK)].map((m) => m[0]))
}

describe('the subtle alias is a border, not ink', () => {
  it('no file paints the hairline as text or as a background', () => {
    const offenders: string[] = []
    for (const file of walk(join(WEB, 'app')).concat(walk(join(WEB, 'src')))) {
      const rel = file.slice(WEB.length + 1)
      for (const utility of subtleAsInk(readFileSync(file, 'utf8'))) {
        offenders.push(`${rel}: ${utility}`)
      }
    }
    expect(
      offenders,
      `the border hairline used as ink or a fill (use a text token, or bg-[var(--bg-subtle)]):\n${offenders.join('\n')}`,
    ).toEqual([])
  })

  it('the law fires on ink and a fill, and passes the border and the arbitrary property', () => {
    // A gate that only ever reads code that passes is not a gate.
    expect(subtleAsInk('<p className="text-subtle">x</p>')).toEqual(['text-subtle'])
    expect(subtleAsInk('<div className="bg-subtle" />')).toEqual(['bg-subtle'])
    expect(subtleAsInk('<div className="border border-subtle" />')).toEqual([])
    expect(subtleAsInk('<ul className="divide-y divide-subtle" />')).toEqual([])
    expect(
      subtleAsInk('<div className="bg-[var(--bg-subtle)] border-[var(--border-subtle)]" />'),
    ).toEqual([])
    expect(subtleAsInk('// text-subtle would be invisible here')).toEqual([])
  })
})
