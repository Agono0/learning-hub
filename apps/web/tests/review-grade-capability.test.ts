/**
 * The grade write refuses a key that holds no `study.state`, and it admits a member seat (#3901,
 * #6794).
 *
 * `POST /api/review` grades a card, which writes the review log and moves the schedule. Its gate is
 * `allowMember: true` plus `requireKeyHolds(principal, ROUTE_CAPABILITIES.studyState)`, and the two
 * halves answer different callers:
 *
 *   - a key must hold `study.state` in its own scopes, and `SCOPE_CAPABILITIES` maps no scope to
 *     that capability, so every key is refused today. A `review:write` scope is how a key would earn
 *     it later; that is the decision #3901 recorded and this file still pins it.
 *   - a member session is admitted, because a review row now records which seat wrote it
 *     (`revlog.actor_id`, migration 774). A member's grade still moves the workspace's one queue
 *     until the per-learner card state row lands, which is the limitation the handler's own comment
 *     carries and `tests/member-seat-two-member-api.test.ts` characterises.
 *
 * The behavioural half is `tests/review-grade-key-refused.test.ts`, which drives a real key against
 * the route. This file is a source check, so it runs without a database. It also pins the one thing
 * a later reader is most likely to tidy away: the capability must not move back onto the session
 * gate, where it would refuse every member, because no built-in role holds `study.state`.
 */
import { readFileSync } from 'node:fs'
import { join } from 'node:path'
import { describe, expect, it } from 'vitest'

const WEB = join(__dirname, '..')
const ROUTE = join(WEB, 'src', 'server', 'handlers', 'review', 'route.ts')
const CATALOG = join(WEB, '..', '..', 'packages', 'core', 'src', 'workspace', 'capabilities.ts')

function handlerBody(text: string, method: string): string {
  const start = text.indexOf(`export const ${method} =`)
  expect(start, `handler ${method}`).toBeGreaterThanOrEqual(0)
  const rest = text.slice(start + 1)
  const next = rest.search(/\nexport const [A-Z]+ =/)
  return next < 0 ? rest : rest.slice(0, next)
}

function codeOnly(body: string): string {
  return body
    .split('\n')
    .map((line) => line.trim())
    .filter((line) => !line.startsWith('*') && !line.startsWith('//'))
    .join('\n')
}

describe('review grade write', () => {
  const text = readFileSync(ROUTE, 'utf8')

  it('holds a key to study.state rather than to the session gate', () => {
    const code = codeOnly(handlerBody(text, 'POST'))
    expect(code).toContain('requireKeyHolds(principal, ROUTE_CAPABILITIES.studyState)')
    // On the session gate the capability would refuse every member: no built-in role holds it.
    expect(code).not.toMatch(/requirePrincipal\(req, \{ capability: 'study\.state' \}\)/)
  })

  it('admits a member session', () => {
    const code = codeOnly(handlerBody(text, 'POST'))
    expect(code).toContain('requirePrincipal(req, { allowMember: true })')
  })

  it('leaves no bare gate in the grade write', () => {
    const code = codeOnly(handlerBody(text, 'POST'))
    expect(code.split('\n').filter((line) => /requirePrincipal\(req\)/.test(line))).toEqual([])
  })

  it('names a capability the catalog declares', () => {
    const catalog = readFileSync(CATALOG, 'utf8')
    expect(catalog).toMatch(/id: 'study\.state'/)
  })
})
