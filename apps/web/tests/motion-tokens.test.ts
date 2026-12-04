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
import { duration, ease, spring, story } from '../src/motion/tokens'
import { MOTION_SURFACES, type MotionArchetype } from '../src/motion/surfaces'
import { SURFACE_NOTES } from '../src/motion/surface-notes'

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
    expect(duration.press).toBe(durationToken('press'))
    expect(duration.base).toBe(durationToken('base'))
    expect(duration.slow).toBe(durationToken('slow'))
    expect(story.entrance).toBe(durationToken('story'))
  })

  it('keeps the duration ramp ordered', () => {
    expect(duration.press).toBeLessThan(duration.micro)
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
      const notes = (SURFACE_NOTES as Record<string, { purpose: string; note: string }>)[id]
      expect(notes, `${id} has an entry in surface-notes.ts`).toBeDefined()
      expect(archetypes.has(spec.archetype), `${id} archetype`).toBe(true)
      expect(notes.purpose.length, `${id} purpose`).toBeGreaterThan(0)
      expect(notes.note.length, `${id} note`).toBeGreaterThan(10)
    }
  })

  it('keeps the notes module and the runtime registry on the same ids', () => {
    expect(Object.keys(SURFACE_NOTES).sort()).toEqual(Object.keys(MOTION_SURFACES).sort())
  })

  it('marks static surfaces as static', () => {
    for (const [id, spec] of Object.entries(MOTION_SURFACES)) {
      const purpose = (SURFACE_NOTES as Record<string, { purpose: string }>)[id].purpose
      if (spec.archetype === 'static') expect(purpose, `${id}`).toBe('static')
    }
  })

  it('keeps scrub reserved: no surface is registered as a story surface', () => {
    // `scrub-story` stays in the archetype union so a story surface can use it the day one
    // exists, but nothing may register it while the app has no hero or narrative section.
    const scrubbing = Object.entries(MOTION_SURFACES).filter(
      ([, spec]) => (spec.archetype as MotionArchetype) === 'scrub-story',
    )
    expect(scrubbing.map(([id]) => id)).toEqual([])
  })

  it('registers the no-animation zones the motion law names', () => {
    // Dense text, forms, tables and in-progress assessment must stay still.
    expect(MOTION_SURFACES['notes.reader'].archetype).toBe('static')
    expect(MOTION_SURFACES['settings.form'].archetype).toBe('static')
    expect(MOTION_SURFACES['databases.table'].archetype).toBe('static')
    expect(MOTION_SURFACES['exam.in-progress'].archetype).toBe('static')
  })
})

describe("the brief's numbers live in the system, each with its surface", () => {
  it('keeps press feedback below the micro-interaction band', () => {
    // 120ms is the acknowledgement that a pointer landed; the brief's 160-260ms band is for
    // micro-interactions, and nothing may blur the two.
    expect(duration.press).toBeLessThan(160)
    expect(duration.micro).toBeGreaterThanOrEqual(160)
    expect(duration.base).toBeLessThanOrEqual(260)
  })

  it('keeps story-surface timing in the 550-850ms band with a 50-75ms stagger', () => {
    expect(story.entrance).toBeGreaterThanOrEqual(550)
    expect(story.entrance).toBeLessThanOrEqual(850)
    expect(story.stagger).toBeGreaterThanOrEqual(50)
    expect(story.stagger).toBeLessThanOrEqual(75)
    // Story timing is above every operate-mode duration: a section entrance is a different
    // thing from a tool-route entrance.
    expect(story.entrance).toBeGreaterThan(duration.slow)
  })

  it('keeps the one spring inside the sanctioned band', () => {
    expect(spring.calm.stiffness).toBeGreaterThanOrEqual(180)
    expect(spring.calm.stiffness).toBeLessThanOrEqual(240)
    expect(spring.calm.damping).toBeGreaterThanOrEqual(26)
    expect(spring.calm.damping).toBeLessThanOrEqual(32)
    expect(spring.calm.mass).toBe(1)
    // A second, faster spring was removed; the token set carries exactly one.
    expect(Object.keys(spring)).toEqual(['calm'])
  })
})
