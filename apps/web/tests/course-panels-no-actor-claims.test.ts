/**
 * A course panel must not name the acting account. The account is the session the page runs in, so
 * a panel that sends `actorId: 'teacher'` is inventing a person; the server refuses it (403
 * actor_mismatch) and the teacher sees a failure instead of a saved change. This test reads the
 * panel sources so the literal cannot creep back in.
 */
import { readFileSync, readdirSync } from 'node:fs'
import { join } from 'node:path'
import { describe, expect, it } from 'vitest'

const COMPONENTS = join(import.meta.dirname, '..', 'src', 'components')

/** Fields the server reads as "who is acting", and the invented names a panel must never send. */
const ACTOR_FIELDS = [
  'actorId',
  'by',
  'grantedBy',
  'reviewerId',
  'releasedBy',
  'markerId',
  'adjudicatorId',
  'reopenedBy',
]

const INVENTED = ['teacher', 'lead', 'owner', 'assistant', 'admin', 'default']

const panels = readdirSync(COMPONENTS).filter(
  (name) => /^Course.*Panel\.tsx$/.test(name) || name === 'CourseStaffPage.tsx',
)

describe('course panels send no invented actor', () => {
  it('has panels to check', () => {
    expect(panels.length).toBeGreaterThanOrEqual(10)
  })

  it.each(panels)('%s names no acting account', (name) => {
    const src = readFileSync(join(COMPONENTS, name), 'utf8')
    for (const field of ACTOR_FIELDS) {
      for (const invented of INVENTED) {
        const claim = new RegExp(`${field}\\s*:\\s*['"\`]${invented}['"\`]`)
        expect(src, `${name} sends ${field}: '${invented}'`).not.toMatch(claim)
      }
    }
  })

  it.each(panels)('%s keeps no placeholder learner id', (name) => {
    const src = readFileSync(join(COMPONENTS, name), 'utf8')
    expect(src).not.toMatch(/learnerId\s*[:=]\s*['"`]default['"`]/)
  })
})
