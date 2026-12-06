import { readFileSync, readdirSync, statSync } from 'node:fs'
import { dirname, join, resolve } from 'node:path'
import { fileURLToPath } from 'node:url'
import { describe, expect, it } from 'vitest'

/**
 * Design-law gate: no raw 100 or 200 status step used as text outside `dark:`.
 *
 * `apps/web/app/globals.css:99-112` aliases the 300, 400 and 500 steps of amber, rose, emerald,
 * sky and cyan onto the mode-aware status tokens, so `text-amber-400` paints `--status-warning-text`
 * and clears AA in light mode. The 100 and 200 steps are not in that block. They paint the raw
 * Tailwind colour in both modes: legible on a dark panel, and about 1.2:1 on a light one. Indigo is
 * aliased too, but its 100 and 200 steps map to `--ac-soft`, an accent *fill* token, so
 * `text-indigo-200` is a bug by construction rather than a near miss.
 *
 * `dark:`-prefixed uses are excluded on purpose, and they are the majority: 91 of the 119 sites in
 * the tree are `dark:text-amber-200`-style, which only paint on a dark panel where the raw step is
 * legible. The law is about the 28 that can paint in light mode, so the matcher counts those.
 *
 * Why a ratchet and not a ban: those 28 cannot be fixed in the same change as the gate, and a gate
 * that has to be switched off is worse than no gate. Each file may not use more than its baseline
 * records, a new site fails here, and the sweep that replaces them lowers or deletes the rows. Stale
 * rows fail too, so a cleaned file cannot leave its allowance behind.
 *
 * Why not fix it in CSS instead: a per-hue `@utility text-amber-200 { color: var(--status-warning-text) }`
 * override would repair every site at once and leave the `bg-*-100/200` fills alone, which colour-level
 * aliasing cannot do without turning those fills into dark blocks. That is the better fix and it is
 * rejected here for one reason: it cannot be verified without a build. A Tailwind override that loses
 * to the built-in utility fails silently, and the page looks fixed while nothing changed. If someone
 * can run a build, take that route; until then this gate is the one that is checkable by reading.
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

const files = walk(join(WEB, 'app')).concat(walk(join(WEB, 'src')))
const sourceOf = new Map(files.map((f) => [f, readFileSync(f, 'utf8')]))

const rel = (f: string) => f.slice(WEB.length + 1)

/** Comments are prose about the law, not the law's subject. */
function stripComments(src: string): string {
  return src.replace(/\/\*[\s\S]*?\*\//g, '').replace(/^\s*\/\/.*$/gm, '')
}

/** Any text utility on a 100 or 200 status step, with its variant prefixes and any opacity. */
const PALE_TEXT =
  /\b((?:[\w-]+:)*)text-(?:amber|rose|emerald|sky|indigo|cyan)-(?:100|200)(?:\/\d+)?\b/g

/** Occurrences that can paint in light mode; `dark:`-scoped ones cannot, so they are not counted. */
function paleTextOccurrences(src: string): string[] {
  return [...stripComments(src).matchAll(PALE_TEXT)]
    .filter((m) => !(m[1] ?? '').split(':').includes('dark'))
    .map((m) => m[0])
}

describe('design laws: no raw 100/200 status step as text in light mode', () => {
  it('no file uses a raw pale status step as text beyond its baseline', () => {
    const counts: Record<string, number> = {}
    for (const [file, src] of sourceOf) {
      const n = paleTextOccurrences(src).length
      if (n > 0) counts[rel(file)] = n
    }
    const baseline = JSON.parse(
      readFileSync(join(WEB, 'tests/design-laws-pale-text-baseline.json'), 'utf8'),
    ) as Record<string, number>

    const grew = Object.entries(counts)
      .filter(([f, n]) => n > (baseline[f] ?? 0))
      .map(([f, n]) => `${f}: ${n} raw pale text classes, baseline ${baseline[f] ?? 0}`)
    expect(
      grew,
      `raw 100/200 status steps used as text beyond the baseline - use the token ` +
        `(text-status-warning-text, text-danger-text, text-status-success-text, ` +
        `text-status-info-text, text-ac-text), or raise the row with a reason:\n${grew.join('\n')}`,
    ).toEqual([])

    const stale = Object.keys(baseline)
      .filter((f) => (counts[f] ?? 0) < baseline[f]!)
      .map((f) => `${f}: baseline ${baseline[f]}, now ${counts[f] ?? 0} - prune the row`)
    expect(stale, `baseline rows that no longer match:\n${stale.join('\n')}`).toEqual([])
  })

  it('the matcher still fires on a pale step, with a variant or an opacity', () => {
    const planted = [
      '<span className="text-amber-200" />',
      '<span className="hover:text-rose-100" />',
      '<span className="group-hover:text-indigo-200" />',
      '<span className="text-xs text-sky-200/90" />',
    ].join('\n')
    expect(paleTextOccurrences(planted)).toEqual([
      'text-amber-200',
      'hover:text-rose-100',
      'group-hover:text-indigo-200',
      'text-sky-200/90',
    ])
  })

  it('leaves dark:-scoped pale text, the aliased steps, the fills and the tokens alone', () => {
    const planted = [
      '<span className="dark:text-amber-200" />',
      '<span className="dark:hover:text-rose-200" />',
      '<span className="text-amber-300 text-rose-400 text-emerald-500" />',
      '<div className="bg-amber-200 bg-indigo-100 border-rose-200" />',
      '<span className="text-status-warning-text text-danger-text text-ac-text" />',
    ].join('\n')
    expect(paleTextOccurrences(planted)).toEqual([])
  })
})
