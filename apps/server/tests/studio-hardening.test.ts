/**
 * The inquiry and feedback studios are served here (and by MCP, the CLI and the in-browser studio).
 * The web app's own /api/inquiry and /api/feedback-studio routes were duplicates of these and were
 * removed; the checks they carried live on these routes (spec 44-07): out-of-range lab settings are
 * a 400, rigor is scored over the trials the caller sends, an unknown feedback scenario is a 404.
 */
import { Readable } from 'node:stream'
import type { IncomingMessage, ServerResponse } from 'node:http'
import { describe, expect, it } from 'vitest'
import { advancedRoutes } from '../src/routes/advanced'
import { feedbackRoutes } from '../src/routes/feedback'

function call(
  routes: { method: string; path: string; handler: (...a: never[]) => unknown }[],
  path: string,
  body: unknown,
) {
  const route = routes.find((r) => r.method === 'POST' && r.path === path)!
  const req = Object.assign(Readable.from([Buffer.from(JSON.stringify(body))]), {
    headers: { 'content-type': 'application/json' },
  }) as unknown as IncomingMessage
  const out: { status: number; body: unknown } = { status: 0, body: null }
  const res = {
    statusCode: 0,
    setHeader() {},
    writeHead(status: number) {
      out.status = status
      return this
    },
    end(chunk?: string) {
      out.body = chunk ? JSON.parse(chunk) : null
    },
  } as unknown as ServerResponse
  return Promise.resolve(
    (route.handler as (a: IncomingMessage, b: ServerResponse) => unknown)(req, res),
  ).then(() => out)
}

describe('inquiry routes', () => {
  it('rejects a setting outside the variable range with a 400 that names it', async () => {
    await expect(
      call(advancedRoutes, '/cognitive/inquiry/trial', {
        labId: 'lab-pendulum-period',
        variableSettings: { length: 100 },
      }),
    ).rejects.toMatchObject({ status: 400, message: expect.stringContaining('length') })
  })

  it('rejects an out-of-range previous setting too', async () => {
    await expect(
      call(advancedRoutes, '/cognitive/inquiry/trial', {
        labId: 'lab-pendulum-period',
        variableSettings: { length: 1 },
        previousSettings: { mass: -3 },
      }),
    ).rejects.toMatchObject({ status: 400, message: expect.stringContaining('mass') })
  })

  it('still runs an in-range trial', async () => {
    const res = await call(advancedRoutes, '/cognitive/inquiry/trial', {
      labId: 'lab-pendulum-period',
      variableSettings: { length: 1.5 },
    })
    expect(res.status).toBe(200)
    expect(
      (res.body as { trial: { observedOutputs: { period: number } } }).trial.observedOutputs.period,
    ).toBeGreaterThan(0)
  })
})

describe('inquiry evaluate', () => {
  it('scores rigor over the trial list the caller sends', async () => {
    const trial = (i: number) => ({
      trialIndex: i,
      variableSettings: { length: 1, mass: 0.5, angle: 15, gravity: 9.81 },
      observedOutputs: { period: 2 },
      votatCompliantWithPrevious: true,
      variedVariableIds: [],
      confoundingVariableIds: [],
    })
    const sent = await call(advancedRoutes, '/cognitive/inquiry/evaluate', {
      labId: 'lab-pendulum-period',
      votatCompliantFraction: 0,
      trials: [trial(0), trial(1)],
    })
    const synthesized = await call(advancedRoutes, '/cognitive/inquiry/evaluate', {
      labId: 'lab-pendulum-period',
      votatCompliantFraction: 0,
    })
    const rigor = (r: { body: unknown }) =>
      (r.body as { metrics: { votatRigorIndex: number } }).metrics.votatRigorIndex
    expect(rigor(sent)).toBe(1)
    expect(rigor(synthesized)).toBeLessThan(1)
  })
})

describe('feedback routes', () => {
  it('answers an unknown scenario with a 404 and an unknown option with a 400', async () => {
    await expect(
      call(feedbackRoutes, '/cognitive/feedback/grade', { scenarioId: 'nope', optionId: 'a' }),
    ).rejects.toMatchObject({ status: 404 })
    await expect(
      call(feedbackRoutes, '/cognitive/feedback/grade', {
        scenarioId: 'fb-math-fraction-addition',
        optionId: 'nope',
      }),
    ).rejects.toMatchObject({ status: 400 })
  })
})
