/**
 * #5850: the REST route and the MCP tool answer the same question, and nothing compared them.
 *
 * `POST /cognitive/causal/counterfactual` and the `causal_counterfactual_simulate` tool both take an
 * evidence map, an intervention, a target and an adjustment set, both run Pearl's three steps on the
 * same standard education SCM, and both report backdoor admissibility and a d-separation path count.
 * Each host was tested in its own file against the engine directly, so a divergence between the two
 * hosts was invisible: two blocks that each pass while disagreeing with each other is not parity, it
 * is two unit tests sharing a family name.
 *
 * This file drives both hosts with the same payload and compares their answers. It is written to be
 * red on the divergence it was written for: before `78d965659c` the route's membership check was
 * `id in model.variables`, which walks the prototype chain, so `constructor` passed the route as a
 * conditioning variable while the tool refused it.
 *
 * The web suite's `tests/setup/temp-db.ts` gives the route a database that opens, so this file sets
 * no `LEARNING_HUB_DB` of its own.
 *
 * The route requires `adjustmentSet` and takes `conditioningSet` as the label beside it; both are
 * sent here, and the answer is compared against the set the route echoes.
 */
import { beforeAll, describe, expect, it } from 'vitest'
import { z } from 'zod'

const PATH = '/cognitive/causal/counterfactual'
const EVIDENCE = { StudyHours: 6, PriorKnowledge: 45, ExamScore: 48 }
const INTERVENTIONS = { StudyHours: 18 }
const TARGET = 'ExamScore'

/** Names that exist on Object.prototype and not in the graph. */
const PROTOTYPE_NAMES = ['constructor', 'toString', 'valueOf', 'hasOwnProperty', '__proto__']

let rest: typeof import('../../server/src/routes').prototypeExemplarRouteJson
let tool: import('../../mcp/src/tool-kit').RegisteredTool

beforeAll(async () => {
  rest = (await import('../../server/src/routes')).prototypeExemplarRouteJson
  const { advancedLearningTools } = await import('../../mcp/src/tools/advanced-learning')
  const found = advancedLearningTools.find((t) => t.name === 'causal_counterfactual_simulate')
  if (!found) throw new Error('causal_counterfactual_simulate is not registered')
  tool = found
})

/**
 * The route takes the set twice, and the two fields are not the same thing on this host: the
 * admissibility answer is computed from `adjustmentSet`, which the schema requires, and
 * `conditioningSet` is the label the web handler sends beside it (checked against the graph's own
 * variable ids). A parity comparison has to name the set in both, or the route would answer about a
 * set the caller never sent and the comparison would be about nothing.
 */
async function askRoute(conditioningSet?: readonly string[]) {
  const body: Record<string, unknown> = {
    evidence: EVIDENCE,
    interventions: INTERVENTIONS,
    targetVariableId: TARGET,
  }
  if (conditioningSet !== undefined) {
    body.adjustmentSet = [...conditioningSet]
    body.conditioningSet = [...conditioningSet]
  }
  return rest('POST', PATH, body)
}

function parseToolArgs(args: Record<string, unknown>) {
  return z.object(tool.inputSchema as unknown as z.ZodRawShape).parse(args)
}

async function askTool(conditioningSet: readonly string[]) {
  const envelope = (await tool.handler(
    parseToolArgs({
      evidence: EVIDENCE,
      interventions: INTERVENTIONS,
      targetVariableId: TARGET,
      conditioningSet: [...conditioningSet],
    }) as never,
  )) as unknown as { content: { text: string }[] }
  return JSON.parse(envelope.content[0]!.text) as {
    factualValue: number
    counterfactualValue: number
    causalLift: number
    isBackdoorAdmissible: boolean
    dSeparationPathsEvaluated: number
    conditioningSet: string[]
  }
}

describe('the counterfactual hosts agree on the set the caller named', () => {
  // `Aptitude` is a pre-treatment node and admissible for do(StudyHours); `WorkingMemoryStrain` sits
  // on the path StudyHours -> WorkingMemoryStrain -> ExamScore, so conditioning on it is
  // post-treatment bias. Two sets that must not give the same answer.
  const SETS = [['Aptitude'], ['WorkingMemoryStrain'], [], ['Aptitude', 'SleepRest']]

  it('gives the same answer on both hosts for every set', async () => {
    for (const set of SETS) {
      const route = await askRoute(set)
      expect(route.status, `route refused ${JSON.stringify(set)}`).toBe(200)
      const fromTool = await askTool(set)
      const where = JSON.stringify(set)
      expect(fromTool.isBackdoorAdmissible, `isBackdoorAdmissible for ${where}`).toBe(
        route.data.isBackdoorAdmissible,
      )
      expect(fromTool.dSeparationPathsEvaluated, `d-separation paths for ${where}`).toBe(
        route.data.dSeparationPathsCount,
      )
      expect(fromTool.factualValue, `factualValue for ${where}`).toBe(route.data.factualValue)
      expect(fromTool.counterfactualValue, `counterfactualValue for ${where}`).toBe(
        route.data.counterfactualValue,
      )
      expect(fromTool.causalLift, `causalLift for ${where}`).toBe(route.data.causalLift)
      // The set the answer was computed from, not the label: `adjustmentSet` is the route's analytic
      // input, and a route that substituted a set of its own would show up here.
      expect(fromTool.conditioningSet, `echoed set for ${where}`).toEqual(route.data.adjustmentSet)
      expect(route.data.conditioningSet, `label for ${where}`).toEqual([...set])
    }
  })

  it('is comparing sets that actually differ, so agreement is not vacuous', async () => {
    const preTreatment = await askRoute(['Aptitude'])
    const postTreatment = await askRoute(['WorkingMemoryStrain'])
    expect(preTreatment.data.isBackdoorAdmissible).not.toBe(postTreatment.data.isBackdoorAdmissible)
    const toolPre = await askTool(['Aptitude'])
    const toolPost = await askTool(['WorkingMemoryStrain'])
    expect(toolPre.isBackdoorAdmissible).not.toBe(toolPost.isBackdoorAdmissible)
  })

  it('refuses a name the graph does not have, on both hosts, naming it', async () => {
    const route = await askRoute(['NotANode'])
    expect(route.status).toBe(400)
    expect(String(route.data.error ?? route.data.message)).toContain('NotANode')
    await expect(askTool(['NotANode'])).rejects.toThrow(/Unknown conditioning variable: NotANode/)
  })

  /**
   * The case this suite exists for. `constructor`, `toString`, `valueOf`, `hasOwnProperty` and
   * `__proto__` are Object.prototype's names, not nodes in the education SCM. Before `78d965659c`
   * the route's `id in model.variables` accepted all five and answered with an admissibility verdict
   * about a graph the caller never named, while the tool refused them - and both hosts' own tests
   * passed, because neither compared the two.
   */
  it('refuses an Object.prototype name on both hosts', async () => {
    for (const name of PROTOTYPE_NAMES) {
      const route = await askRoute([name])
      expect(route.status, `route accepted ${name} as a conditioning variable`).toBe(400)
      expect(String(route.data.error ?? route.data.message), `route did not name ${name}`).toContain(
        name,
      )
      await expect(askTool([name]), `tool accepted ${name}`).rejects.toThrow(
        new RegExp(`Unknown conditioning variable: ${name.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')}`),
      )
    }
  })

  /**
   * The divergence this file used to record is gone. It said the route filled in `['Aptitude']` when
   * nobody named a set while the tool refused, and that the case would become an equality case when
   * the route's field became required. It is required now, so both hosts refuse a body that names no
   * set: the route answers 400 and the tool's schema throws. An agreement case, not a relaxed one.
   */
  it('refuses a body that names no set, on both hosts', async () => {
    const route = await askRoute()
    expect(route.status).toBe(400)
    expect(() =>
      parseToolArgs({ evidence: EVIDENCE, interventions: INTERVENTIONS, targetVariableId: TARGET }),
    ).toThrow(/conditioningSet/)
  })
})
