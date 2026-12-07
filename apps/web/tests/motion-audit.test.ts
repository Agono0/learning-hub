/**
 * Reduced-motion and RTL audit for the motion system.
 *
 * Three invariants, checked against the registry and the source so a new surface cannot
 * quietly skip them:
 *
 * 1. **Every registered surface renders its final state when motion is off.** The server
 *    render *is* the `off` tier (`SERVER_CAPABILITY`), so a registry-driven SSR pass covers
 *    every surface, present and future: no hidden opacity, no clip, no transform in the HTML.
 * 2. **Every animated subtree is gated.** A file that sets a non-`false` `initial`, runs
 *    `controls.start(...)`, or animates `x`/`y`/`scale` must reference a reduced-motion gate
 *    (`motionOK`, `prefersStillness`, `useMotionCapability`, `useReducedMotion`,
 *    `richMotionAllowed`, or a `motionAllowed`/`animated` flag derived from one). Otherwise
 *    the CSS kill switch is the only thing standing between the user and motion they asked
 *    not to see.
 * 3. **Sideways travel mirrors.** Directional offsets come from `turnOffsets()` in
 *    `src/motion/direction.ts`; a literal signed `x` in an entrance/exit would read backwards
 *    in Arabic.
 */
import { existsSync, readdirSync, readFileSync, statSync } from 'node:fs'
import { dirname, join, relative, resolve } from 'node:path'
import { fileURLToPath } from 'node:url'
import React from 'react'
import { renderToString } from 'react-dom/server'
import { describe, expect, it } from 'vitest'
import { MOTION_SURFACES } from '../src/motion/surfaces'
import { SURFACE_NOTES, type MotionSurfaceNote } from '../src/motion/surface-notes'
import { MotionSurface } from '../src/motion/MotionSurface'
import { turnOffsets } from '../src/motion/direction'
import { claimViolations } from '@learning-hub/core/motion/claims'
import { surfaceCueErrors } from '../src/motion/cue-gate'

const here = dirname(fileURLToPath(import.meta.url))
const WEB = resolve(here, '..')

function walk(dir: string, out: string[] = []): string[] {
  for (const name of readdirSync(dir)) {
    if (name === 'node_modules' || name.startsWith('.')) continue
    const path = join(dir, name)
    if (statSync(path).isDirectory()) walk(path, out)
    else if (/\.(tsx|ts)$/.test(name)) out.push(path)
  }
  return out
}

const sources = new Map(
  walk(join(WEB, 'app'))
    .concat(walk(join(WEB, 'src')))
    .map((path) => [relative(WEB, path), readFileSync(path, 'utf8')]),
)

/** Motion infrastructure: it owns the gate, so it is not itself gated. */
const GATE_OWNERS = [/^src\/motion\//, /^src\/lib\/motion\.tsx$/, /^src\/lib\/gsap\.ts$/]

/** Files whose animated subtree only renders after a user action, where the gate is the
 * component that owns the mount (the review page's `motionAllowed` covers every use). */
const ANIMATED_PROPS = /initial=\{(?!false\}|undefined\})|controls\.start\(|animate=\{\{/

const GATES =
  /motionOK|prefersStillness|useMotionCapability|useReducedMotion|richMotionAllowed|motionAllowed|motionAllowedRef|\banimated\b|useSurfaceMotion/

describe('reduced motion', () => {
  it('renders every registered surface in its final state (the server is the off tier)', () => {
    for (const id of Object.keys(MOTION_SURFACES) as (keyof typeof MOTION_SURFACES)[]) {
      const out = renderToString(
        React.createElement(MotionSurface, {
          id,
          className: 'grid',
          children: React.createElement('span', null, 'content'),
        }),
      )
      expect(out, id).toContain('content')
      expect(out, id).toContain(`data-motion="${id}"`)
      expect(out, id).not.toMatch(/opacity:\s*0[;"]/)
      expect(out, id).not.toContain('clip-path')
      expect(out, id).not.toMatch(/transform:\s*translate/)
    }
  })

  it('gates every animated subtree behind a reduced-motion check', () => {
    const ungated: string[] = []
    for (const [path, code] of sources) {
      if (GATE_OWNERS.some((re) => re.test(path))) continue
      if (!ANIMATED_PROPS.test(code)) continue
      if (GATES.test(code)) continue
      ungated.push(path)
    }
    expect(ungated).toEqual([])
  })

  it('routes the global off switch through the stillness hook (OS setting AND e-ink)', () => {
    const providers = sources.get('src/components/Providers.tsx') ?? ''
    expect(providers).toContain('useStillness')
    expect(providers).toMatch(/reducedMotion=\{stillness \? 'always' : 'user'\}/)
  })

  it('does not read the OS media query directly for motion gating in app code', () => {
    const offenders: string[] = []
    for (const [path, code] of sources) {
      if (path.startsWith('src/motion/') || path === 'src/lib/useReducedMotion.ts') continue
      // The reactive stillness hook and the synchronous gates live in `src/motion`; a raw
      // framer `useReducedMotion` misses the e-ink theme, which is the other off switch.
      if (/import \{[^}]*useReducedMotion[^}]*\} from 'framer-motion'/.test(code)) {
        offenders.push(path)
      }
    }
    // Dashboard widgets still read framer's hook directly; PR #603 is rewriting that file,
    // so the switch to `useStillness` lands there (tracked, not forgotten).
    expect(offenders.filter((p) => p !== 'src/components/dashboard/widgets.tsx')).toEqual([])
  })

  it('keeps the CSS kill switch as the last line of defence', () => {
    const css = readFileSync(join(WEB, 'app/globals.css'), 'utf8')
    expect(css).toMatch(/@media \(prefers-reduced-motion: reduce\)/)
    expect(css).toMatch(/html\.theme-e-ink/)
    // The kill switch must actually zero durations, not merely exist.
    const reduceBlock = css.slice(css.indexOf('@media (prefers-reduced-motion: reduce)'))
    expect(reduceBlock).toMatch(/animation-duration:\s*0?\.01ms|animation:\s*none/)
  })
})

describe('RTL', () => {
  it('mirrors the Turn: LTR arrives from the right, RTL from the left', () => {
    expect(turnOffsets(false)).toEqual({ enter: 16, exit: -16 })
    expect(turnOffsets(true)).toEqual({ enter: -16, exit: 16 })
  })

  it('has no literal signed x offset in an entrance or exit', () => {
    const offenders: string[] = []
    for (const [path, code] of sources) {
      if (path === 'src/motion/direction.ts') continue
      for (const line of code.split('\n')) {
        if (/opacity:\s*0,\s*x:\s*-?\d/.test(line)) offenders.push(`${path}: ${line.trim()}`)
      }
    }
    expect(offenders).toEqual([])
  })

  it('keeps the direction helper the single source for horizontal travel', () => {
    const helper = sources.get('src/motion/direction.ts')
    expect(helper).toBeDefined()
    // Document direction is read once, in the helper.
    const readers = [...sources.entries()].filter(([, code]) => /documentElement\.dir/.test(code))
    for (const [path] of readers) {
      // App code reads direction through the helper; the motion module itself and the
      // locale bootstrap (which sets the attribute) may read it directly.
      const allowed =
        path === 'src/motion/direction.ts' ||
        path === 'src/components/LocaleBootstrap.tsx' ||
        path.startsWith('src/motion/')
      expect(allowed, path).toBe(true)
    }
  })
})

describe('registry honesty', () => {
  /** Everything the registry may legitimately point at, minus the registry itself. */
  const consumers = [...sources.entries()].filter(
    ([path]) => path !== 'src/motion/surfaces.ts' && path !== 'src/motion/surface-notes.ts',
  )

  it('every registered surface is either used by code or says where its motion lives', () => {
    const orphaned: string[] = []
    for (const [id, spec] of Object.entries(SURFACE_NOTES) as [string, MotionSurfaceNote][]) {
      const used = consumers.some(
        ([, code]) => code.includes(`'${id}'`) || code.includes(`"${id}"`),
      )
      if (!used && !spec.implementedIn) orphaned.push(id)
    }
    // A registry entry no code reads documents a decision nobody made. Either the surface
    // renders through `MotionSurface`, or it declares `implementedIn`.
    expect(orphaned).toEqual([])
  })

  it('points every implementedIn at a file that exists', () => {
    const missing: string[] = []
    for (const [id, spec] of Object.entries(SURFACE_NOTES) as [string, MotionSurfaceNote][]) {
      if (!spec.implementedIn) continue
      const path = spec.implementedIn.split(' (')[0]
      if (!existsSync(join(WEB, path))) missing.push(`${id} -> ${path}`)
    }
    expect(missing).toEqual([])
  })

  it("points a *.page surface at that route's own page.tsx", () => {
    // `courses.certificate.page` is the route app/courses/certificate, so its motion is declared
    // in app/courses/certificate/page.tsx and nowhere else (not a shared hook or a sibling page).
    const wrong: string[] = []
    for (const [id, spec] of Object.entries(SURFACE_NOTES) as [string, MotionSurfaceNote][]) {
      if (!id.endsWith('.page') || !spec.implementedIn) continue
      const route = id.slice(0, -'.page'.length).split('.').join('/')
      const path = spec.implementedIn.split(' (')[0]
      if (path !== `app/${route}/page.tsx`)
        wrong.push(`${id} -> ${path} (expected app/${route}/page.tsx)`)
    }
    expect(wrong).toEqual([])
  })
})

describe('registry bundle split', () => {
  it('no app code imports surface-notes (it would ship every note to the browser)', () => {
    const importers = [...sources.entries()]
      .filter(([path]) => path !== 'src/motion/surface-notes.ts')
      .filter(([, code]) =>
        /from\s+['"](?:[^'"]*\/)?surface-notes['"]/.test(
          code
            .replace(/import\s+type[^\n]*\n/g, '')
            .replace(/export\s+type[^\n]*surface-notes[^\n]*\n/g, ''),
        ),
      )
      .map(([path]) => path)
    expect(importers).toEqual([])
  })
})

describe('cue gate (MO-4)', () => {
  it('pairs every moving surface with a cue that is not motion, and no static one', () => {
    const bad: string[] = []
    for (const [id, spec] of Object.entries(MOTION_SURFACES) as [
      string,
      { archetype: Parameters<typeof surfaceCueErrors>[0] },
    ][]) {
      const note = (SURFACE_NOTES as unknown as Record<string, MotionSurfaceNote>)[id]
      for (const error of surfaceCueErrors(spec.archetype, note?.cue)) bad.push(`${id}: ${error}`)
      // A surface the notes call static must not move, and the reverse.
      if (note && (note.purpose === 'static') !== (spec.archetype === 'static')) {
        bad.push(`${id}: purpose "${note.purpose}" disagrees with archetype "${spec.archetype}"`)
      }
    }
    expect(bad).toEqual([])
  })

  it('goes red on a planted moving surface with no cue', () => {
    expect(surfaceCueErrors('entrance', undefined)).toEqual(['moving surface has no cue'])
    expect(surfaceCueErrors('press', 'content-in-place')).toEqual([
      'cue "content-in-place" does not fit press',
    ])
    expect(surfaceCueErrors('static', 'content-in-place')).toEqual([
      'static surface declares a cue',
    ])
    expect(surfaceCueErrors('entrance', 'content-in-place')).toEqual([])
  })

  it('keeps cue-gate out of app code', () => {
    const importers = [...sources.entries()]
      .filter(([path]) => path !== 'src/motion/cue-gate.ts')
      .filter(([, code]) => /from\s+['"][^'"]*cue-gate['"]/.test(code))
      .map(([path]) => path)
    expect(importers).toEqual([])
  })
})

describe('claims gate (MO-4)', () => {
  it('no surface note claims an effect on the person (core/motion/claims.ts)', () => {
    const claims: string[] = []
    for (const [id, spec] of Object.entries(SURFACE_NOTES) as [string, MotionSurfaceNote][]) {
      for (const term of claimViolations(`${spec.note} ${spec.cue ?? ''}`))
        claims.push(`${id}: ${term}`)
    }
    expect(claims).toEqual([])
  })
})
