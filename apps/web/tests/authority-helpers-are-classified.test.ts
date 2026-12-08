/**
 * The authority helpers are classified, or the suite says so.
 *
 * `callerRefusal` in `@/server/authority` enforces `COURSE_STAFF_CAPABILITY` as a constant inside
 * its own body, so a route that gates through it names no capability at the call site. The
 * generator reads capabilities from call sites, which means this helper was invisible to it: a
 * route that opens with a read capability and then calls `callerRefusal` recorded the read alone.
 * `AUTHORITY_HELPERS` in the generator is where that fixed capability is written down.
 *
 * The list is only worth having if it cannot fall behind the module, so this suite holds both ends:
 * every export from the authority module is in the map, and every entry in the map still names a
 * helper that exists and still enforces the capability it is listed with. A new helper added to that
 * module fails here until somebody says what it enforces - which is the point, because the failure
 * the map exists to prevent is a gate nobody classified, not a gate nobody wrote.
 */
import { readFileSync } from 'node:fs'
import { COURSE_STAFF_CAPABILITY } from '@/server/curriculum-identity'
import { describe, expect, it } from 'vitest'
import { AUTHORITY_HELPERS } from '../../../scripts/gen-key-route-policy.mjs'

const SOURCE = readFileSync(new URL('../src/server/authority.ts', import.meta.url), 'utf8')

/** Every function the authority module exports, by name. */
const EXPORTED = [...SOURCE.matchAll(/export\s+(?:async\s+)?function\s+(\w+)/g)].map((m) => m[1])

describe('the authority helpers are classified', () => {
  it('exports at least one helper, so the check below is not vacuous', () => {
    expect(EXPORTED.length).toBeGreaterThan(0)
  })

  it('names every helper the authority module exports', () => {
    expect(EXPORTED.filter((name) => !(name in AUTHORITY_HELPERS))).toEqual([])
  })

  it('lists no helper the module does not export', () => {
    expect(Object.keys(AUTHORITY_HELPERS).filter((name) => !EXPORTED.includes(name))).toEqual([])
  })

  it('lists callerRefusal with the capability its body requires', () => {
    const body = /export\s+function\s+callerRefusal\b[\s\S]*?\n}/.exec(SOURCE)?.[0] ?? ''
    expect(body).toContain('hasCapability(')
    expect(body).toContain('COURSE_STAFF_CAPABILITY')
    expect(AUTHORITY_HELPERS.callerRefusal).toBe(COURSE_STAFF_CAPABILITY)
  })
})
