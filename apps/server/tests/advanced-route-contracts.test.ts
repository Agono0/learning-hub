/**
 * The /cognitive routes must match the contracts of the core functions they call.
 *
 * - /cognitive/srl/evaluate takes 0..10 scores and core's maturity index takes 0..1 and clamps, so
 *   the route has to divide by ten. Passed raw, every score from 1 up gave index 1 and the tier
 *   `autonomous_master`.
 * - /cognitive/skills/run named an unknown skill and ran the first one. Core's
 *   executeSkillSimulation refuses an unknown name on purpose; the route resolved the skill first
 *   with its own `?? first` and never reached that refusal.
 */
import { mkdtempSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { describe, expect, it } from 'vitest'
import { prototypeExemplarRouteJson } from '../src/routes'

process.env.LEARNING_HUB_DB = join(mkdtempSync(join(tmpdir(), 'lh-adv-route-')), 'db.sqlite')

const srl = (a: number, b: number, c: number) =>
  prototypeExemplarRouteJson('POST', '/cognitive/srl/evaluate', {
    forethoughtScore: a,
    performanceScore: b,
    reflectionScore: c,
  })

describe('POST /cognitive/srl/evaluate', () => {
  it('does not give 1/1/1, 5/5/5, 10/10/10 and 1/10/10 the same answer', async () => {
    const results = await Promise.all([srl(1, 1, 1), srl(5, 5, 5), srl(10, 10, 10), srl(1, 10, 10)])
    const indexes = results.map((r) => r.data.maturityIndex)
    expect(new Set(indexes).size).toBe(4)
    expect(indexes).toEqual([0.1, 0.5, 1, 0.69])
    expect(results[0]!.data.maturityTier).not.toBe('autonomous_master')
    expect(results[2]!.data.maturityTier).toBe('autonomous_master')
  })
})

describe('POST /cognitive/skills/run', () => {
  const run = (skillName: string) =>
    prototypeExemplarRouteJson('POST', '/cognitive/skills/run', { skillName, topic: 'x' })

  it('runs a known skill', async () => {
    const known = (await prototypeExemplarRouteJson('GET', '/cognitive/skills/catalog')).data
      .skills as { name: string }[]
    const { status, data } = await run(known[0]!.name)
    expect(status).toBe(200)
    expect(data.skill).toBe(known[0]!.name)
  })

  it('refuses an unknown skill and names the known ones, instead of running the first', async () => {
    const { status, data } = await run('no-such-skill')
    expect(status).toBe(404)
    expect(String(data.error ?? data.message)).toMatch(/Unknown skill 'no-such-skill'\. Known skills: /)
  })

  it('does not read an Object.prototype name as a skill', async () => {
    for (const name of ['constructor', 'toString', '__proto__']) {
      const { status } = await run(name)
      expect(status).toBe(404)
    }
  })
})

/**
 * #5850: /cognitive/causal/counterfactual conditioned on a literal `['Aptitude']` whatever the
 * caller sent, so `isBackdoorAdmissible` and `dSeparationPathsCount` answered "is {Aptitude}
 * admissible for this pair" and never the question a caller would ask. The adjustment set is the
 * one part of a backdoor analysis that is the caller's decision.
 *
 * These cases pin the field through the real route table: a set that includes a descendant of the
 * treatment is refused as inadmissible, the same call conditioning on Aptitude is not, an id the
 * graph does not contain is a 400 instead of being conditioned on as if it were a node, and a body
 * that names no set is refused with the field named.
 *
 * The contract here is `adjustmentSet`, required. #6346 had the route default the set to
 * `['Aptitude']` and report the default in `defaultsApplied`; that is the case these tests now
 * refuse, because the adjustment set is the analytic input rather than a formatting choice. A route
 * that picks it is answering a question the caller did not ask, and saying which default it applied
 * leaves the caller reading an answer to someone else's question. `conditioningSet` is still
 * accepted, defaulted and reported, but only as the label the web host handler sends: it is never
 * the set the admissibility answer is computed from.
 */
describe('POST /cognitive/causal/counterfactual', () => {
  const base = {
    evidence: { Aptitude: 50, StudyHours: 6, SleepRest: 50, ExamScore: 52 },
    interventions: { StudyHours: 16 },
    targetVariableId: 'ExamScore',
  }
  const ask = (extra: Record<string, unknown>) =>
    prototypeExemplarRouteJson('POST', '/cognitive/causal/counterfactual', { ...base, ...extra })

  it('lets the caller choose the adjustment set', async () => {
    const onAptitude = await ask({ adjustmentSet: ['Aptitude'] })
    const onOutcome = await ask({ adjustmentSet: ['ExamScore'] })
    expect(onAptitude.status).toBe(200)
    expect(onOutcome.status).toBe(200)
    expect(onAptitude.data.isBackdoorAdmissible).toBe(true)
    expect(onOutcome.data.isBackdoorAdmissible).toBe(false)
  })

  it('refuses a body that names no adjustment set, and names the field', async () => {
    const omitted = await ask({})
    expect(omitted.status).toBe(400)
    expect(JSON.stringify(omitted.data)).toContain('adjustmentSet')
    // A label is not the question: sending `conditioningSet` alone does not stand in for the set the
    // answer is computed from, so it is refused the same way.
    const labelled = await ask({ conditioningSet: ['Aptitude'] })
    expect(labelled.status).toBe(400)
    expect(JSON.stringify(labelled.data)).toContain('adjustmentSet')
  })

  it('reports the label it defaulted instead of inventing it', async () => {
    const defaulted = await ask({ adjustmentSet: ['SleepRest'] })
    expect(defaulted.status).toBe(200)
    expect(defaulted.data.defaultsApplied).toEqual(['conditioningSet=[Aptitude]'])
    expect(defaulted.data.conditioningSet).toEqual(['Aptitude'])
    expect(defaulted.data.adjustmentSet).toEqual(['SleepRest'])
    const supplied = await ask({ adjustmentSet: ['SleepRest'], conditioningSet: ['SleepRest'] })
    expect(supplied.data.defaultsApplied).toEqual([])
    expect(supplied.data.conditioningSet).toEqual(['SleepRest'])
  })

  it('accepts an empty adjustment set as the caller choosing none', async () => {
    const none = await ask({ adjustmentSet: [] })
    expect(none.status).toBe(200)
    expect(none.data.adjustmentSet).toEqual([])
  })

  it('refuses a conditioning variable the graph does not contain', async () => {
    const unknown = await ask({ adjustmentSet: ['Aptitude'], conditioningSet: ['no-such-variable'] })
    expect(unknown.status).toBe(400)
    expect(JSON.stringify(unknown.data)).toContain('no-such-variable')
  })

  it('refuses a prototype name, which is not a variable in the graph either', async () => {
    // `id in model.variables` walks the prototype chain, so `constructor`, `toString`, `valueOf`,
    // `hasOwnProperty` and `__proto__` all passed the membership check. The route then conditioned on
    // a variable that does not exist and answered with an admissibility verdict about a graph the
    // caller never named.
    for (const id of ['constructor', 'toString', 'valueOf', 'hasOwnProperty', '__proto__']) {
      const res = await ask({ adjustmentSet: ['Aptitude'], conditioningSet: [id] })
      expect(res.status, `${id} was accepted as a conditioning variable`).toBe(400)
      expect(JSON.stringify(res.data)).toContain(id)
    }
  })
})
