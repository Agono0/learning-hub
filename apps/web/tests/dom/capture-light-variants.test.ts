import fs from 'node:fs'
import path from 'node:path'
import { describe, expect, it } from 'vitest'

/**
 * The capture flow, in the same shape as `panel-light-variants.test.ts`.
 *
 * Capture panels sit on the light theme's own pane (white at 62%, `--glass-bg`,
 * globals.css:265), so a `border-white/10` hairline or a `bg-white/5` fill paints nothing there
 * and the row loses its edge. Each site keeps the white value under `dark:` and gets a neutral
 * value for light, so a dark render is unchanged.
 *
 * A near-opaque white (`bg-white/60` and up) is a frosted light surface rather than a dark-only
 * value, and white on a strong fill is the correct pairing in both modes: neither is flagged.
 */
const dir = path.join(import.meta.dirname, '../../src/components/capture')
const WHITE =
  /(?<![\w:/-])((?:hover:|focus:|active:|group-hover:)?)(border|bg|text|divide|ring)-white\/(\d+)(?![\w/-])/g
const SOLID =
  /bg-(?:indigo|emerald|red|rose|sky|violet|amber|blue|teal|fuchsia|pink|purple|orange|cyan)-(?:5|6|7|8|9)00(?!\d)|bg-\(--ac-strong\)|bg-\(--danger-strong\)/
const STRING = /"([^"\n]*)"|'([^'\n]*)'/g
const NEAR_OPAQUE = new Set(['50', '60', '70', '80', '90'])

function files(dir: string): string[] {
  const out: string[] = []
  for (const entry of fs.readdirSync(dir, { withFileTypes: true })) {
    const p = path.join(dir, entry.name)
    if (entry.isDirectory()) out.push(...files(p))
    else if (entry.name.endsWith('.tsx')) out.push(p)
  }
  return out
}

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

describe('the capture flow keeps a light variant for every dark-only utility', () => {
  it.each(files(dir).sort())('%s', (file) => {
    const bad = fs
      .readFileSync(file, 'utf8')
      .split('\n')
      .flatMap((line, i) => offenders(line).map((t) => `${i + 1}: ${t}`))
    expect(bad).toEqual([])
  })
})
