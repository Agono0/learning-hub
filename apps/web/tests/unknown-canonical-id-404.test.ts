/**
 * An id the canonical set does not hold is refused, not replaced by the first item (#5851).
 *
 * Every studio handler under `src/server/handlers/*\/route.ts` ended its canonical lookup with
 * `?? <canonical>[0]!`. A POST naming a scenario, passage or suite that does not exist answered
 * 200 describing the *first* one: a submission was scored against a different scenario, a
 * simulation ran on a different model, and the response echoed the substituted id back. Nothing
 * downstream could tell it happened, which is why the assertion here is the status and the code
 * and not only "it does not throw".
 *
 * The field's own zod default still supplies an id when the caller omits it, and that default
 * names a real item, so an omitted id still answers 200. Only an id the caller sent has to exist.
 */
import { beforeAll, describe, expect, it } from 'vitest'
import { mkdtempSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { OwnerRequest as Request } from './helpers/principal'

const tempDbFile = join(mkdtempSync(join(tmpdir(), 'lh-unknown-canonical-')), 'canon.db')
process.env.LEARNING_HUB_DB = tempDbFile

const UNKNOWN = 'no-such-canonical-item'

type Modules = {
  collaborative: typeof import('../src/server/handlers/collaborative/route')
  systemDynamics: typeof import('../src/server/handlers/system-dynamics/route')
  knowledgeSpace: typeof import('../src/server/handlers/knowledge-space/route')
  peerInstruction: typeof import('../src/server/handlers/peer-instruction/route')
  reciprocal: typeof import('../src/server/handlers/reciprocal-teaching/route')
  zpd: typeof import('../src/server/handlers/zpd/route')
  cognitiveLoad: typeof import('../src/server/handlers/cognitive-load/route')
}
let M: Modules

/** The canonical sets, so a valid id in the acceptance test comes from the registry itself. */
type Content = {
  collaborative: typeof import('@learning-hub/core/collaborative/content')
  systemDynamics: typeof import('@learning-hub/core/system-dynamics')
  knowledgeSpace: typeof import('@learning-hub/core/knowledge-space')
  peerInstruction: typeof import('@learning-hub/core/peer-instruction')
  reciprocal: typeof import('@learning-hub/core/reciprocal-teaching')
  zpd: typeof import('@learning-hub/core/dynamic-assessment')
  cognitiveLoad: typeof import('@learning-hub/core/cognitive-load')
}
let C: Content

beforeAll(async () => {
  M = {
    collaborative: await import('../src/server/handlers/collaborative/route'),
    systemDynamics: await import('../src/server/handlers/system-dynamics/route'),
    knowledgeSpace: await import('../src/server/handlers/knowledge-space/route'),
    peerInstruction: await import('../src/server/handlers/peer-instruction/route'),
    reciprocal: await import('../src/server/handlers/reciprocal-teaching/route'),
    zpd: await import('../src/server/handlers/zpd/route'),
    cognitiveLoad: await import('../src/server/handlers/cognitive-load/route'),
  }
  C = {
    collaborative: await import('@learning-hub/core/collaborative/content'),
    systemDynamics: await import('@learning-hub/core/system-dynamics'),
    knowledgeSpace: await import('@learning-hub/core/knowledge-space'),
    peerInstruction: await import('@learning-hub/core/peer-instruction'),
    reciprocal: await import('@learning-hub/core/reciprocal-teaching'),
    zpd: await import('@learning-hub/core/dynamic-assessment'),
    cognitiveLoad: await import('@learning-hub/core/cognitive-load'),
  }
})

function post(path: string, body: unknown): Request {
  return new Request(`http://localhost/api/${path}`, {
    method: 'POST',
    headers: { 'content-type': 'application/json' },
    body: JSON.stringify(body),
  })
}

type Envelope = { error?: string; code?: string; detail?: { kind?: string; known?: string[] } }

/**
 * The refusal, asserted on the wire: status 404, `code: unknown_id`, the family in `detail.kind`,
 * the ids that do exist in `detail.known` (and not the one that does not), and the same ids in the
 * sentence for a client that only reads the message.
 */
async function expectRefusal(res: Response, kind: string, known: readonly string[]) {
  expect(res.status).toBe(404)
  const body = (await res.json()) as Envelope
  expect(body.code).toBe('unknown_id')
  expect(body.detail?.kind).toBe(kind)
  expect(body.detail?.known).toEqual([...known])
  expect(body.detail?.known).not.toContain(UNKNOWN)
  expect(body.error).toContain(`Unknown ${kind}: ${UNKNOWN}`)
  expect(body.error).toContain('Known: ')
  return body
}

const submission = {
  scenarioId: UNKNOWN,
  learnerInitialPosition: 'Late-LTP provides the primary substrate for synaptic efficacy.',
  dialogueTurns: [],
  jointSynthesis: 'Integrated model coordinating both perspectives.',
  individualTransferAnswer: 'Applied to a parallel domain.',
}

const hypothesis = {
  scenarioId: UNKNOWN,
  classifiedVariables: [],
  identifiedLoops: [],
  identifiedArchetype: 'fixes_that_fail',
  proposedHighLeverageIntervention: 'None',
  predictedBehavior: 'exponential_growth',
}

describe('POST /api/collaborative refuses an unknown scenario', () => {
  const ids = () => C.collaborative.CANONICAL_COLLABORATIVE_SCENARIOS.map((s) => s.id)

  it('evaluate', async () => {
    const res = await M.collaborative.POST(
      post('collaborative', { action: 'evaluate', submission }),
    )
    await expectRefusal(res, 'collaborative scenario', ids())
  })

  it('partner', async () => {
    const res = await M.collaborative.POST(
      post('collaborative', { action: 'partner', scenarioId: UNKNOWN, learnerTurnText: 'Because.' }),
    )
    await expectRefusal(res, 'collaborative scenario', ids())
  })

  it('deck', async () => {
    const res = await M.collaborative.POST(post('collaborative', { action: 'deck', scenarioId: UNKNOWN }))
    await expectRefusal(res, 'collaborative scenario', ids())
  })
})

describe('POST /api/system-dynamics refuses an unknown scenario', () => {
  const ids = () => C.systemDynamics.CANONICAL_SYSTEM_DYNAMICS_SCENARIOS.map((s) => s.id)

  it('evaluate', async () => {
    const res = await M.systemDynamics.POST(post('system-dynamics', { action: 'evaluate', hypothesis }))
    await expectRefusal(res, 'system dynamics scenario', ids())
  })

  it('simulate', async () => {
    const res = await M.systemDynamics.POST(
      post('system-dynamics', { action: 'simulate', scenarioId: UNKNOWN }),
    )
    await expectRefusal(res, 'system dynamics scenario', ids())
  })

  it('deck', async () => {
    const res = await M.systemDynamics.POST(post('system-dynamics', { action: 'deck', scenarioId: UNKNOWN }))
    await expectRefusal(res, 'system dynamics scenario', ids())
  })
})

describe('POST /api/knowledge-space refuses an unknown domain', () => {
  it('start_session', async () => {
    const res = await M.knowledgeSpace.POST(
      post('knowledge-space', { action: 'start_session', domainId: UNKNOWN }),
    )
    await expectRefusal(
      res,
      'knowledge space',
      C.knowledgeSpace.getCanonicalKnowledgeSpaces().map((s) => s.domainId),
    )
  })
})

describe('POST /api/peer-instruction refuses an unknown suite', () => {
  it('calculate_metrics', async () => {
    const res = await M.peerInstruction.POST(
      post('peer-instruction', { action: 'calculate_metrics', suiteId: UNKNOWN }),
    )
    await expectRefusal(
      res,
      'concep test suite',
      C.peerInstruction.getCanonicalConcepTestSuites().map((s) => s.id),
    )
  })
})

describe('POST /api/reciprocal-teaching refuses an unknown passage', () => {
  it('evaluate_session', async () => {
    const res = await M.reciprocal.POST(
      post('reciprocal-teaching', { action: 'evaluate_session', passageId: UNKNOWN }),
    )
    await expectRefusal(
      res,
      'text passage',
      C.reciprocal.CANONICAL_TEXT_PASSAGES.map((p) => p.id),
    )
  })
})

describe('POST /api/zpd refuses an unknown scenario', () => {
  it('calculate_metrics', async () => {
    const res = await M.zpd.POST(post('zpd', { action: 'calculate_metrics', scenarioId: UNKNOWN }))
    await expectRefusal(
      res,
      'zpd scenario',
      C.zpd.listZpdScenarios().map((s) => s.id),
    )
  })
})

describe('POST /api/cognitive-load refuses an unknown scenario', () => {
  it('evaluate_telemetry', async () => {
    const res = await M.cognitiveLoad.POST(
      post('cognitive-load', { action: 'evaluate_telemetry', scenarioId: UNKNOWN }),
    )
    await expectRefusal(
      res,
      'cognitive load scenario',
      Object.keys(C.cognitiveLoad.CALIBRATED_COGNITIVE_LOAD_SCENARIOS),
    )
  })
})

describe('an id from the set, and an omitted id, still answer 200', () => {
  it('each handler resolves the id it is given', async () => {
    const calls: Array<[string, Promise<Response>]> = [
      [
        'collaborative',
        M.collaborative.POST(
          post('collaborative', {
            action: 'deck',
            scenarioId: C.collaborative.CANONICAL_COLLABORATIVE_SCENARIOS[0]!.id,
          }),
        ),
      ],
      [
        'system-dynamics',
        M.systemDynamics.POST(
          post('system-dynamics', {
            action: 'simulate',
            scenarioId: C.systemDynamics.CANONICAL_SYSTEM_DYNAMICS_SCENARIOS[0]!.id,
          }),
        ),
      ],
      [
        'knowledge-space',
        M.knowledgeSpace.POST(
          post('knowledge-space', {
            action: 'start_session',
            domainId: C.knowledgeSpace.getCanonicalKnowledgeSpaces()[0]!.domainId,
          }),
        ),
      ],
      [
        'peer-instruction',
        M.peerInstruction.POST(
          post('peer-instruction', {
            action: 'calculate_metrics',
            suiteId: C.peerInstruction.getCanonicalConcepTestSuites()[0]!.id,
          }),
        ),
      ],
      [
        'reciprocal-teaching',
        M.reciprocal.POST(
          post('reciprocal-teaching', {
            action: 'evaluate_session',
            passageId: C.reciprocal.CANONICAL_TEXT_PASSAGES[0]!.id,
          }),
        ),
      ],
      [
        'zpd',
        M.zpd.POST(
          post('zpd', { action: 'calculate_metrics', scenarioId: C.zpd.listZpdScenarios()[0]!.id }),
        ),
      ],
      [
        'cognitive-load',
        M.cognitiveLoad.POST(
          post('cognitive-load', {
            action: 'evaluate_telemetry',
            scenarioId: Object.keys(C.cognitiveLoad.CALIBRATED_COGNITIVE_LOAD_SCENARIOS)[0]!,
          }),
        ),
      ],
    ]
    const statuses = await Promise.all(calls.map(async ([name, p]) => [name, (await p).status]))
    expect(Object.fromEntries(statuses)).toEqual({
      collaborative: 200,
      'system-dynamics': 200,
      'knowledge-space': 200,
      'peer-instruction': 200,
      'reciprocal-teaching': 200,
      zpd: 200,
      'cognitive-load': 200,
    })
  })

  it('an omitted id falls back to the field default, which names a real item', async () => {
    // zpd's `scenarioId` carries a zod default; that default is a real scenario, so a body that
    // omits the field resolves rather than refusing. A body that *sends* a bad id does not.
    const res = await M.zpd.POST(post('zpd', { action: 'calculate_metrics' }))
    expect(res.status).toBe(200)
  })
})
