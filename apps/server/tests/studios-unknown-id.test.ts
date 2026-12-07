/**
 * The studios routes refused nothing: an id that is not in the canonical set was replaced by the
 * first one, and the answer described a case the caller never asked for. The web handlers for the
 * same evaluations already refuse it (apps/web/src/server/handlers/anchored/route.ts L64,
 * contrasting/route.ts L50), so the REST route was the host that disagreed.
 */
import { mkdtempSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { describe, expect, it } from 'vitest'
import { prototypeExemplarRouteJson } from '../src/routes'

process.env.LEARNING_HUB_DB = join(mkdtempSync(join(tmpdir(), 'lh-studios-')), 'db.sqlite')

describe('studios routes refuse an unknown id', () => {
  const cases: [string, string, Record<string, unknown>][] = [
    ['/cognitive/anchored/evaluate', 'caseId', {}],
    ['/cognitive/anchored/sensitivity', 'caseId', {}],
    ['/cognitive/anchored/deck', 'caseId', {}],
    ['/cognitive/contrasting/evaluate', 'setId', {}],
    ['/cognitive/contrasting/deck', 'setId', {}],
    ['/cognitive/collaborative/partner', 'scenarioId', {}],
    ['/cognitive/collaborative/evaluate', 'scenarioId', {}],
    ['/cognitive/collaborative/deck', 'scenarioId', {}],
    ['/cognitive/system-dynamics/simulate', 'scenarioId', {}],
    ['/cognitive/system-dynamics/evaluate', 'scenarioId', {}],
    ['/cognitive/system-dynamics/deck', 'scenarioId', {}],
  ]

  it.each(cases)('%s answers 404 for an unknown %s', async (path, field, rest) => {
    const { status, data } = await prototypeExemplarRouteJson('POST', path, {
      ...rest,
      [field]: 'no-such-id',
    })
    expect(status).toBe(404)
    expect(String(data.error)).toContain('no-such-id')
    expect(String(data.error)).toContain('Known: ')
  })

  it('still answers a known id', async () => {
    const { status } = await prototypeExemplarRouteJson('POST', '/cognitive/contrasting/evaluate', {
      setId: 'set-density-buoyancy',
    })
    expect(status).toBe(200)
  })
})
