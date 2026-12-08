import { readFileSync } from 'node:fs'
import { dirname, join } from 'node:path'
import { fileURLToPath } from 'node:url'
import { describe, expect, it } from 'vitest'
import { RULE_IDS } from '../src/skills/skills-engine'

/**
 * `RULE_IDS` is the list a reader words a violation from. It is only worth anything if it is the
 * whole list the auditor can emit, and the auditor is one long function with four `violations.push`
 * calls in it, so the list cannot be derived at runtime without running every rule against code
 * that trips it - which would miss a fifth rule that no fixture trips.
 *
 * So this reads the source of the auditor instead, the way `lane-catalogs-per-page.test.ts` reads the
 * page that paints a key. Both directions: an id the auditor emits and the list does not name would
 * be a rule nobody words, and an id the list names that the auditor cannot emit is a case a reader
 * would write for nothing.
 */
const ENGINE = join(dirname(fileURLToPath(import.meta.url)), '..', 'src', 'skills', 'skills-engine.ts')
const source = readFileSync(ENGINE, 'utf8')

/** The ids the auditor pushes, read from its `ruleId:` literals. */
const emitted = [...source.matchAll(/ruleId:\s*(\d+)/g)].map((match) => Number(match[1]))

describe('the auditor rule ids', () => {
  it('finds the pushes at all', () => {
    expect(emitted.length).toBeGreaterThan(0)
  })

  it('emits only ids RULE_IDS names', () => {
    const listed = new Set<number>(RULE_IDS)
    for (const id of emitted) expect(listed.has(id), `the auditor emits rule ${id}`).toBe(true)
  })

  it('emits every id RULE_IDS names', () => {
    const seen = new Set(emitted)
    for (const id of RULE_IDS) expect(seen.has(id), `RULE_IDS names rule ${id}`).toBe(true)
  })

  it('lists each id once', () => {
    expect(new Set(RULE_IDS).size).toBe(RULE_IDS.length)
  })
})
