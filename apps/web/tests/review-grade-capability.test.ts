/**
 * The grade write asks for `study.state`, and it stays owner-only (#3901).
 *
 * `POST /api/review` graded a card after `requirePrincipal(req)` and nothing else, so an
 * owner-issued key reached it whatever its scopes were. It now names `study.state`, the capability
 * the sibling study-state routes use. No scope maps to that capability, so every key is refused
 * today; that is the decision recorded on #3901, and a `review:write` scope is how a key would earn
 * it later, not an un-gating of this route.
 *
 * The handler needs a database to run, so this is a source check. It also pins the one thing a
 * later reader is most likely to "tidy" by accident: swapping in `requireLearner`, which admits
 * member sessions and would change who may grade, not only who may not.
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

describe('review grade write', () => {
  const text = readFileSync(ROUTE, 'utf8')

  it('asks for study.state', () => {
    expect(handlerBody(text, 'POST')).toContain(
      "requirePrincipal(req, { capability: 'study.state' })",
    )
  })

  it('leaves no bare gate in the grade write', () => {
    const code = handlerBody(text, 'POST')
      .split('\n')
      .map((line) => line.trim())
      .filter((line) => !line.startsWith('*') && !line.startsWith('//'))
    expect(code.filter((line) => /requirePrincipal\(req\)/.test(line))).toEqual([])
  })

  it('stays owner-only rather than admitting members through requireLearner', () => {
    // Prose in the handler's comment names both on purpose; only the code is checked.
    const code = handlerBody(text, 'POST')
      .split('\n')
      .map((line) => line.trim())
      .filter((line) => !line.startsWith('*') && !line.startsWith('//'))
      .join('\n')
    expect(code).not.toMatch(/requireLearner\s*\(/)
    expect(code).not.toMatch(/allowMember/)
  })

  it('names a capability the catalog declares', () => {
    const catalog = readFileSync(CATALOG, 'utf8')
    expect(catalog).toMatch(/id: 'study\.state'/)
  })
})
