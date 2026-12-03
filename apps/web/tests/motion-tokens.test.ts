/**
 * Motion-system integrity.
 *
 * 1. `src/motion/tokens.ts` must mirror the CSS motion tokens in `app/globals.css`. They
 *    drifted once already (the old `clayEase` still mirrored a springy curve that the CSS
 *    `--ease-clay` had already replaced with expo-out), and a duplicated easing is invisible
 *    until something feels wrong.
 * 2. The surface registry must stay honest: every entry says why it moves, static surfaces
 *    say so, and every archetype is a real one.
 */
import { readFileSync } from 'node:fs'
import { dirname, resolve } from 'node:path'
import { fileURLToPath } from 'node:url'
import { describe, expect, it } from 'vitest'
import { duration, ease } from '../src/motion/tokens'
import { MOTION_SURFACES } from '../src/motion/surfaces'

const here = dirname(fileURLToPath(import.meta.url))
const css = readFileSync(resolve(here, '../app/globals.css'), 'utf8').replace(
  /\/\*[\s\S]*?\*\//g,
  '',
)

function bezier(name: string): number[] {
  const match = css.match(new RegExp(`--ease-${name}:\\s*cubic-bezier\\(([^)]*)\\)`))
  if (!match?.[1]) throw new Error(`--ease-${name} not found in globals.css`)
  return match[1]
    .split(',')
    .map((part) => Number(part.trim()))
    .filter((n) => !Number.isNaN(n))
}

function durationToken(name: string): number {
  const match = css.match(new RegExp(`--duration-${name}:\\s*(\\d+)ms`))
  if (!match?.[1]) throw new Error(`--duration-${name} not found in globals.css`)
  return Number(match[1])
}

describe('motion tokens mirror the CSS tokens', () => {
  it('keeps every easing curve identical to globals.css', () => {
    // `settle` is the CSS `--ease-clay` curve (the default settle), the rest map by name.
    expect([...ease.settle]).toEqual(bezier('clay'))
    expect([...ease.enter]).toEqual(bezier('enter'))
    expect([...ease.move]).toEqual(bezier('move'))
    expect([...ease.drawer]).toEqual(bezier('drawer'))
    expect([...ease.exit]).toEqual(bezier('exit'))
  })

  it('keeps the shared durations identical to globals.css', () => {
    expect(duration.base).toBe(durationToken('base'))
    expect(duration.slow).toBe(durationToken('slow'))
  })

  it('keeps the duration ramp ordered', () => {
    expect(duration.instant).toBeLessThan(duration.micro)
    expect(duration.micro).toBeLessThan(duration.base)
    expect(duration.base).toBeLessThan(duration.slow)
    // Micro-interactions stay under the 300ms ceiling from the motion law.
    expect(duration.base).toBeLessThanOrEqual(300)
  })
})

describe('the surface registry stays honest', () => {
  const archetypes = new Set([
    'entrance',
    'list-stagger',
    'masked-reveal',
    'shared-layout',
    'press',
    'scrub-story',
    'static',
  ])

  it('gives every surface an archetype, a purpose and a note', () => {
    for (const [id, spec] of Object.entries(MOTION_SURFACES)) {
      expect(archetypes.has(spec.archetype), `${id} archetype`).toBe(true)
      expect(spec.purpose.length, `${id} purpose`).toBeGreaterThan(0)
      expect(spec.note.length, `${id} note`).toBeGreaterThan(10)
    }
  })

  it('marks static surfaces as static and keeps scrub for story surfaces only', () => {
    for (const [id, spec] of Object.entries(MOTION_SURFACES)) {
      if (spec.archetype === 'static') expect(spec.purpose, `${id}`).toBe('static')
      if (spec.archetype === 'scrub-story') expect(id.startsWith('story.'), `${id}`).toBe(true)
    }
  })

  it('registers the no-animation zones the motion law names', () => {
    // Dense text, forms, tables and in-progress assessment must stay still.
    expect(MOTION_SURFACES['notes.reader'].archetype).toBe('static')
    expect(MOTION_SURFACES['settings.form'].archetype).toBe('static')
    expect(MOTION_SURFACES['databases.table'].archetype).toBe('static')
    expect(MOTION_SURFACES['exam.in-progress'].archetype).toBe('static')
  })
})
