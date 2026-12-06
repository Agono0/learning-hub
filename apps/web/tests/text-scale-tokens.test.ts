/**
 * Text size scale: every font size in the app follows the reader's text-size setting.
 *
 * SET-021 rule 5 says the root token is multiplied and components must not set absolute body
 * sizes; PLAT-766 is the same rule from the other end, the reader who picks "Extra large" and
 * still cannot read the labels. The setting works by changing `<html>`'s font-size
 * (`html[data-lh-font-scale]` in globals.css), so only rem and em sizes move with it. 1,238
 * arbitrary px sizes were frozen against it. `text-[10px]` and `text-[11px]` were 1,177 of
 * them, the micro labels on every HUD and studio card. Nothing failed, because nothing checked.
 * This is the check.
 *
 * Node-only (fs), same shape as theme-token-resolution.test.ts: it reads the CSS the app ships
 * and the source it ships it for. It is a guard against the class, not a lint of every size.
 */
import { readFileSync, readdirSync } from 'node:fs'
import { dirname, join, relative, resolve as pathResolve } from 'node:path'
import { fileURLToPath } from 'node:url'
import { describe, expect, it } from 'vitest'
import { FONT_SCALE_PERCENT } from '@learning-hub/core/settings/appearance'

const here = dirname(fileURLToPath(import.meta.url))
const WEB = pathResolve(here, '..')

const globalsCss = readFileSync(join(WEB, 'app/globals.css'), 'utf8')

/** The micro steps, as the px each one replaced at a 16px root. Value must be px / 16 in rem. */
const SCALE: Record<string, number> = {
  7: 0.4375,
  8: 0.5,
  9: 0.5625,
  10: 0.625,
  11: 0.6875,
  12: 0.75,
  13: 0.8125,
  15: 0.9375,
  17: 1.0625,
  21: 1.3125,
}

/** Every file under `dir` with one of the given extensions. */
function walk(dir: string, extensions: string[]): string[] {
  const out: string[] = []
  for (const entry of readdirSync(dir, { withFileTypes: true })) {
    const path = join(dir, entry.name)
    if (entry.isDirectory()) out.push(...walk(path, extensions))
    else if (extensions.some((ext) => entry.name.endsWith(ext))) out.push(path)
  }
  return out
}

/** The source that paints type: every component, page and stylesheet the web app ships. */
const SOURCES = [
  ...walk(join(WEB, 'src'), ['.tsx', '.ts', '.css']),
  ...walk(join(WEB, 'app'), ['.tsx', '.ts', '.css']),
]

/** A px font size, arbitrary (`text-[11px]`) or plain (`font-size: 11px` in a class). */
const PX_FONT_SIZE = /text-\[\d+(?:\.\d+)?px\]/

describe('text size scale', () => {
  it('declares every micro step in rem', () => {
    for (const [name, rem] of Object.entries(SCALE)) {
      const declared = new RegExp(`--text-${name}:\\s*([^;]+);`).exec(globalsCss)
      expect(declared, `--text-${name} must be declared in globals.css`).toBeTruthy()
      expect(declared?.[1].trim(), `--text-${name} must be rem so it follows the root`).toBe(
        `${rem}rem`,
      )
    }
  })

  it('paints no font size in px, so the text-size setting can move it', () => {
    const offenders: string[] = []
    for (const file of SOURCES) {
      readFileSync(file, 'utf8')
        .split('\n')
        .forEach((line, index) => {
          if (PX_FONT_SIZE.test(line)) offenders.push(`${relative(WEB, file)}:${index + 1}`)
        })
    }
    expect(offenders, 'px font sizes are frozen against the reader’s text size').toEqual([])
  })

  it('uses only steps the scale declares', () => {
    const used = new Set<string>()
    for (const file of SOURCES) {
      for (const match of readFileSync(file, 'utf8').matchAll(/\btext-(\d{1,2})\b/g)) {
        used.add(match[1])
      }
    }
    const undeclared = [...used].filter((name) => !(name in SCALE)).sort()
    expect(undeclared, 'a text-<n> class with no --text-<n> token paints nothing').toEqual([])
  })

  it('keeps the smallest step legible at the largest text size', () => {
    // The setting multiplies the root by FONT_SCALE_PERCENT (Extra large = 130%), and a rem is
    // measured against the root, so the smallest step lands at 7px * 1.3 = 9.1px, above the 9px
    // the app already used for its tiniest label, and above 9px at every larger scale too.
    const smallest = Math.min(...Object.keys(SCALE).map(Number))
    expect(smallest * (FONT_SCALE_PERCENT.xlarge / 100)).toBeGreaterThanOrEqual(9)
  })
})
