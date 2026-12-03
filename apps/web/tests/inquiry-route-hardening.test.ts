import { describe, expect, it } from 'vitest'
import { POST } from '../src/server/handlers/inquiry/route'
import { ownerHeaders } from './helpers/principal'

const post = (body: unknown) =>
  POST(
    new Request('http://localhost/api/inquiry', {
      method: 'POST',
      headers: { ...ownerHeaders(), 'Content-Type': 'application/json' },
      body: JSON.stringify(body),
    }),
  )

const trial = (overrides: Record<string, unknown>) => ({
  trialIndex: 0,
  variableSettings: { length: 1, mass: 0.5, angle: 15, gravity: 9.81 },
  observedOutputs: { period: 2 },
  votatCompliantWithPrevious: true,
  variedVariableIds: [],
  confoundingVariableIds: [],
  ...overrides,
})

describe('POST /api/inquiry input hardening', () => {
  it('rejects a setting outside the variable range', async () => {
    const res = await post({
      action: 'run_trial',
      labId: 'lab-pendulum-period',
      variableSettings: { length: 100 },
    })

    expect(res.status).toBe(400)
    const json = await res.json()
    expect(JSON.stringify(json)).toContain('length')
    expect(JSON.stringify(json)).toContain('0.2')
  })

  it('rejects an out-of-range previous setting too', async () => {
    const res = await post({
      action: 'calculate_metrics',
      labId: 'lab-pendulum-period',
      variableSettings: { length: 1 },
      previousSettings: { mass: -3 },
    })

    expect(res.status).toBe(400)
    expect(JSON.stringify(await res.json())).toContain('mass')
  })

  it('still runs an in-range trial', async () => {
    const res = await post({
      action: 'run_trial',
      labId: 'lab-pendulum-period',
      variableSettings: { length: 1.5 },
    })

    expect(res.status).toBe(200)
    const json = await res.json()
    expect(json.success).toBe(true)
    expect(json.trial.observedOutputs.period).toBeGreaterThan(0)
  })

  it('scores rigor over the trial list the caller sends', async () => {
    const withTrials = await post({
      action: 'calculate_metrics',
      labId: 'lab-pendulum-period',
      variableSettings: { length: 1.5, mass: 0.9 },
      trials: [trial({ trialIndex: 0 }), trial({ trialIndex: 1 })],
    })
    const synthesized = await post({
      action: 'calculate_metrics',
      labId: 'lab-pendulum-period',
      variableSettings: { length: 1.5, mass: 0.9 },
    })

    expect(withTrials.status).toBe(200)
    expect(synthesized.status).toBe(200)
    const withTrialsJson = await withTrials.json()
    const synthesizedJson = await synthesized.json()
    expect(withTrialsJson.metrics.votatRigorIndex).toBe(1)
    expect(synthesizedJson.metrics.votatRigorIndex).toBeLessThan(1)
  })
})
