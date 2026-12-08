/**
 * The course surface composes the gate in exactly one place (#2848 stage two, shape 1).
 *
 * `courseActor` is the one named composition: `requirePrincipal` with `allowMember: true` and the
 * capability the route names, returning the course actor the routes hand around. A curriculum
 * handler that writes that composition out for itself looks identical at the call site and is not:
 * the copy is where a later edit drops `allowMember` and every member session starts answering 403
 * `not_owner`, or where a route quietly asks for a different capability than its neighbours.
 *
 * `course-actor-member-boundary.test.ts` proves what the composition admits today. This file proves
 * there is only one of it, and fails on a new copy rather than on the member who discovers it.
 *
 * It scans source, not behaviour, on purpose: the defect is a second copy existing, and a copy that
 * happens to be correct today is still the one a hurried edit breaks tomorrow.
 */
import { readFileSync, readdirSync } from 'node:fs'
import { dirname, join, relative } from 'node:path'
import { fileURLToPath } from 'node:url'
import { describe, expect, it } from 'vitest'

const root = join(dirname(fileURLToPath(import.meta.url)), '..')
const COMPOSITION = join(root, 'src/server/curriculum-identity.ts')
const CURRICULUM = join(root, 'src/server/handlers/curriculum')

/** Every `.ts` under the curriculum handlers, so a new route is covered the day it lands. */
function curriculumSources(): string[] {
  const out: string[] = []
  const walk = (dir: string) => {
    for (const entry of readdirSync(dir, { withFileTypes: true })) {
      const full = join(dir, entry.name)
      if (entry.isDirectory()) walk(full)
      else if (entry.name.endsWith('.ts')) out.push(full)
    }
  }
  walk(CURRICULUM)
  return out.sort()
}

describe('the course gate is composed once', () => {
  const sources = curriculumSources()

  it('scans the curriculum handlers and refuses an empty set', () => {
    // A scan that finds nothing passes every assertion below for the wrong reason.
    expect(sources.length).toBeGreaterThan(20)
  })

  it('has no curriculum handler writing the composition out by hand', () => {
    const offenders = sources.filter((file) =>
      /requirePrincipal\([^)]*allowMember:\s*true/.test(readFileSync(file, 'utf8')),
    )
    expect(offenders.map((file) => relative(root, file))).toEqual([])
  })

  it('keeps the composition in curriculum-identity.ts, once', () => {
    const source = readFileSync(COMPOSITION, 'utf8')
    const copies = source.match(/allowMember:\s*true/g) ?? []
    expect(copies.length).toBe(1)
    expect(source).toMatch(/export async function courseActor\(/)
  })

  it('sends the submissions route through the composition rather than around it', () => {
    const source = readFileSync(join(CURRICULUM, 'submissions/route.ts'), 'utf8')
    expect(source).toMatch(/courseActor\(req, 'content\.read'\)/)
    expect(source).not.toMatch(/requirePrincipal\([^)]*allowMember:\s*true/)
  })
})
