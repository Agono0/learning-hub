/**
 * #5851: an id that names nothing was answered with a 200 about a *different* canonical item.
 *
 * Every cognitive route ended its lookup with `?? <canonical>[0]!`, so `POST /cognitive/threshold/liminal`
 * with `conceptId: "no-such-concept"` ran against `tc_pointers_memory` and answered 200 describing it.
 * Where the response echoed an id it echoed the substituted one, so the only way a client could notice
 * was to compare the ids itself.
 *
 * The refusal is the one the anchored and contrasting routes already answer (#5867): 404,
 * `code: unknown_id`, the known ids in the sentence. This change adds `detail: { kind, known }` on the
 * sites it fixes, so a client can retry against the real set without parsing the sentence.
 *
 * These cases pin the refusal through the real route table, and pin that the schema's own `.default()`
 * still resolves an omitted field: a field the caller left out is not an id the caller sent.
 */
import { mkdtempSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { describe, expect, it } from 'vitest'
import { prototypeExemplarRouteJson } from '../src/routes'

process.env.LEARNING_HUB_DB = join(mkdtempSync(join(tmpdir(), 'lh-unknown-id-')), 'db.sqlite')

describe('an id the canonical set does not contain', () => {
  const cases: [string, Record<string, unknown>, string, string[] | null][] = [
    [
      '/cognitive/threshold/liminal',
      { conceptId: 'no-such-concept', probeResponses: {} },
      'threshold concept',
      ['tc_pointers_memory'],
    ],
    [
      '/cognitive/pi/evaluate',
      { suiteId: 'nope', q1InitialOptionId: 'opt-a', q1RevoteOptionId: 'opt-b', q2TransferOptionId: 'opt-q2-a' },
      'concep test suite',
      ['ct-thermal-expansion-plate'],
    ],
    ['/cognitive/rt/peer', { passageId: 'nope' }, 'text passage', ['passage-endosymbiosis']],
    ['/cognitive/kst/deck', { domainId: 'nope' }, 'knowledge space', ['elementary-algebra']],
    [
      '/cognitive/kst/deck',
      { domainId: 'elementary-algebra', stateId: 'no-such-state' },
      'knowledge state',
      null,
    ],
  ]

  it.each(cases)('%s refuses an unknown id with 404 and names what exists', async (path, body, kind, known) => {
    const { status, data } = await prototypeExemplarRouteJson('POST', path, body)
    expect(status).toBe(404)
    expect(data.code).toBe('unknown_id')
    const detail = data.detail as { kind: string; known: string[] }
    expect(detail.kind).toBe(kind)
    if (known) expect(detail.known).toEqual(expect.arrayContaining(known))
    // A state id inside a real space still lists that space's states, never an empty refusal.
    expect(detail.known.length).toBeGreaterThan(0)
    expect(String(data.error)).toContain('Known: ')
    expect(String(data.error)).toContain(kind)
  })

  it('still answers the schema default when the field is omitted', async () => {
    const { status, data } = await prototypeExemplarRouteJson('POST', '/cognitive/kst/deck', {})
    expect(status).toBe(200)
    expect(data).toMatchObject({ ok: true, domainId: 'elementary-algebra' })
  })
})
