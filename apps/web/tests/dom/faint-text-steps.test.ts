import fs from 'node:fs'
import path from 'node:path'
import { describe, expect, it } from 'vitest'

/**
 * The 200 and 300 steps of the neutral ramp are surface values, not text values.
 *
 * `--color-neutral-200` and `--color-neutral-300` resolve to the light end of the ramp in both
 * modes (the ink remap in globals.css covers 400 and 500 only), so `text-neutral-200` on a light
 * pane measures about 1.2:1 and `text-neutral-300` about 1.6:1. Where one of them was doing real
 * work it came from a surface that used to be dark: a heading, a label or a paragraph that now sits
 * on white.
 *
 * The fix keeps the dark half and gives the light half a real ink: `text-strong` where the text
 * carries weight (headings, `font-semibold`) and `text-tertiary` where it is a muted paragraph.
 *
 * Not flagged, on purpose:
 * - a string that already carries a `dark:text-` half, since the pair is the point;
 * - a string that paints its own dark fill (`bg-slate-800/900/950`, `bg-neutral-800/900`,
 *   `bg-black/…`), where a light step is correct in both themes;
 * - a file that declares a `dark` scope: inside a declared island the light steps are right.
 */
const WEB = path.join(import.meta.dirname, '../..')
// These four are scoped in #5572; on this branch they are still unscoped islands.
const ISLANDED_ELSEWHERE = new Set([
  'src/components/ConstellationStudio.tsx',
  'src/components/DifficultyAuditStudio.tsx',
  'src/components/SchemaDistillationStudio.tsx',
  'src/components/InteractiveMindmapStudio.tsx',
])

const STEP = /(?<![\w:/-])text-(?:neutral|slate)-(?:200|300)(?![\w/-])/g
const STRING = /"([^"\n]*)"|'([^'\n]*)'/g
const SCOPE = /(?:^|[\s"'`])dark(?=[\s"'`])/m
const DARK_FILL = /(?<![\w:/-])bg-(?:slate|neutral|zinc)-(?:8|9)\d\d|bg-black\/|bg-\(--hub-(?:sunken|panel)\)/

function files(dir: string): string[] {
  const out: string[] = []
  for (const entry of fs.readdirSync(dir, { withFileTypes: true })) {
    const p = path.join(dir, entry.name)
    if (entry.isDirectory()) out.push(...files(p))
    else if (entry.name.endsWith('.tsx')) out.push(p)
  }
  return out
}

describe('the faint steps of the ramp are not used as text on a light pane', () => {
  it('no light-step text without a dark half', () => {
    const bad: string[] = []
    for (const file of [...files(path.join(WEB, 'src')), ...files(path.join(WEB, 'app'))]) {
      const rel = path.relative(WEB, file)
      if (ISLANDED_ELSEWHERE.has(rel)) continue
      const src = fs.readFileSync(file, 'utf8')
      if (SCOPE.test(src)) continue
      for (const line of src.split('\n')) {
        for (const m of line.matchAll(STRING)) {
          const body = m[1] ?? m[2] ?? ''
          if (body.includes('dark:text-')) continue
          if (DARK_FILL.test(body)) continue
          for (const hit of body.matchAll(STEP)) bad.push(`${rel}: ${hit[0]}`)
        }
      }
    }
    expect(bad).toEqual([])
  })
})
