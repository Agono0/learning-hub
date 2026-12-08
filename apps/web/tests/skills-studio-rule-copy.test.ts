import { readFileSync } from 'node:fs'
import { dirname, join } from 'node:path'
import { fileURLToPath } from 'node:url'
import { describe, expect, it } from 'vitest'
import { RULE_IDS } from '@learning-hub/core/skills/skills-engine'

/**
 * The audit tab words a rule violation from its numeric id and keeps the engine's English for an id
 * it does not know. That fallback is deliberate: a rule that postdates this build has no copy, and
 * the engine's sentence is better than a dotted key. It is also how a new rule ships in English on
 * an Arabic screen with nothing failing, because the fallback is indistinguishable from correct.
 *
 * `RULE_IDS` is the auditor's own list of the ids it can emit, so this holds the switch to it in both
 * directions: a missing case is a rule rendered in English, and a case for an id the auditor cannot
 * emit is copy nobody can reach and nobody will notice going stale.
 *
 * The switch is inline in the component's JSX and cannot be imported, so this reads the source - the
 * same shape `lane-catalogs-per-page.test.ts` uses for a registration that only exists in a file.
 */
const WEB = join(dirname(fileURLToPath(import.meta.url)), '..')
const STUDIO = 'src/components/SkillsStudio.tsx'
const source = readFileSync(join(WEB, STUDIO), 'utf8')

/** The switch alone: from the `ruleCopy` declaration to the render that follows it. */
function switchSource(text: string): string {
  const start = text.indexOf('const ruleCopy')
  const end = text.indexOf('return violations.length === 0', start)
  if (start === -1) throw new Error(`${STUDIO} has no ruleCopy`)
  if (end === -1 || end < start) throw new Error(`${STUDIO}'s ruleCopy is not followed by the audit render`)
  return text.slice(start, end)
}

const body = switchSource(source)

/** The ids the switch has a case for. */
const cases = [...body.matchAll(/case\s+(\d+)\s*:/g)].map((match) => Number(match[1]))

/** One case's body: from its `case N:` to the next case or the default. */
function arm(id: number): string {
  const start = body.indexOf(`case ${id}:`)
  if (start === -1) return ''
  const nextCase = body.indexOf('case ', start + 1)
  const fallback = body.indexOf('default:', start)
  const ends = [nextCase, fallback].filter((at) => at !== -1)
  const end = ends.length > 0 ? Math.min(...ends) : body.length
  return body.slice(start, end)
}

describe('SkillsStudio words every rule id the auditor can report', () => {
  it('has a case for each id and no case for an id the auditor cannot emit', () => {
    expect([...cases].sort((a, b) => a - b)).toEqual([...RULE_IDS].sort((a, b) => a - b))
  })

  it.each([...RULE_IDS])('rule %i words a name, a message and a remedy', (id) => {
    const words = arm(id)
    for (const part of ['name', 'message', 'remedy']) {
      expect(words, `rule ${id} has no ${part}`).toContain(`s4m.skills.rule${id}.${part}`)
    }
  })

  it('keeps the engine wording for an id this build does not know', () => {
    const fallback = body.indexOf('default:')
    expect(fallback, `${STUDIO} has no default arm`).toBeGreaterThan(-1)
    expect(body.slice(fallback), 'the default arm does not fall back to the engine').toContain(
      'return null',
    )
  })
})
