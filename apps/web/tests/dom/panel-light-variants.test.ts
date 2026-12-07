import fs from 'node:fs'
import path from 'node:path'
import { describe, expect, it } from 'vitest'

/**
 * The panel family, in the same shape as `hud-light-variants.test.tsx`.
 *
 * Every panel here draws its own card rows rather than using `.panel`, and most of them were
 * written against a dark backdrop: a faint white edge (`border-white/10`), a faint white fill
 * (`bg-white/5`) and muted white text. On the light theme the pane behind them is white at 62%
 * (`--glass-bg`, globals.css:265), so a white/10 hairline and a white/5 fill paint nothing: the
 * row loses its surface and its border, and white/70 text sits at about 1.1:1.
 *
 * The fix is the one the HUDs already use: give the light theme a real value and keep the dark
 * theme exactly as it was (`border-neutral-200 dark:border-white/10`,
 * `bg-neutral-100 dark:bg-white/5`, `text-neutral-600 dark:text-white/70`).
 *
 * A near-opaque white (`bg-white/60` and up) is a frosted light surface, not a dark-only value,
 * and white on a strong fill is the correct pairing in both modes, so neither is flagged.
 */
const dir = path.join(import.meta.dirname, '../../src/components')
// The widget preview shows a widget in the mode the reader picks, so one branch of it is a dark
// tile on purpose, in both themes.
const ALLOWED = new Set(['WidgetSettingsPanel.tsx'])
const files = fs
  .readdirSync(dir)
  .filter((f) => f.endsWith('Panel.tsx') && !ALLOWED.has(f))
  .sort()

const WHITE =
  /(?<![\w:/-])((?:hover:|focus:|active:|group-hover:)?)(border|bg|text|divide|ring)-white\/(\d+)(?![\w/-])/g
const SOLID =
  /bg-(?:indigo|emerald|red|rose|sky|violet|amber|blue|teal|fuchsia|pink|purple|orange|cyan)-(?:5|6|7|8|9)00(?!\d)|bg-\(--ac-strong\)|bg-\(--danger-strong\)/
const STRING = /"([^"\n]*)"|'([^'\n]*)'/g
const NEAR_OPAQUE = new Set(['50', '60', '70', '80', '90'])

/** White utilities in one class string that have no dark half and no strong fill to sit on. */
function offenders(line: string): string[] {
  const bad: string[] = []
  for (const m of line.matchAll(STRING)) {
    const body = m[1] ?? m[2] ?? ''
    const solid = SOLID.test(body)
    for (const w of body.matchAll(WHITE)) {
      const [, prefix, family, step] = w
      if (family === 'bg' && NEAR_OPAQUE.has(step!)) continue
      if (body.includes(`dark:${prefix}${family}-`)) continue
      if (solid && family !== 'bg') continue
      bad.push(`${prefix}${family}-white/${step}`)
    }
  }
  return bad
}

describe('the panel family keeps a light variant for every dark-only utility', () => {
  it.each(files)('%s', (file) => {
    const bad = fs
      .readFileSync(path.join(dir, file), 'utf8')
      .split('\n')
      .flatMap((line, i) => offenders(line).map((t) => `${i + 1}: ${t}`))
    expect(bad).toEqual([])
  })

  it('a converted row carries both halves of the pair', () => {
    const src = fs.readFileSync(path.join(dir, 'CommunityItemsPanel.tsx'), 'utf8')
    expect(src).toContain('border-neutral-200 dark:border-white/10')
    expect(src).toContain('bg-neutral-100 dark:bg-white/5')
  })
})
