/**
 * @file apps/web/tests/strict-equilibrium-session-schemas.test.ts
 * @description Unknown keys in an equilibrium session payload must be rejected,
 * not silently dropped, on every host that accepts one: the shared core schema,
 * the headless route (POST /cognitive/equilibrium) and the MCP tool
 * (reflective_equilibrium).
 */

import { describe, expect, it } from 'vitest'
import { Readable } from 'node:stream'
import type { IncomingMessage, ServerResponse } from 'node:http'
import { z } from 'zod'
import { equilibriumSessionStateSchema } from '../../../packages/core/src/equilibrium/reflective-equilibrium-engine'
import { dispatch } from '../../../apps/server/src/routes'
import { cognitiveTools } from '../../../apps/mcp/src/tools/cognitive'

const UNKNOWN_KEY = 'neverExistedInAnyVersion'

const validSessionState = {
  suiteId: 'distributed_consensus_wre',
  resolvedTriadStrategies: { triad_cap_serializability_dilemma: 'reformulate_theory' },
  recordedPredictions: [],
}

/** POST a JSON body through the real dispatcher, which maps ApiError to a status + envelope. */
async function postEquilibrium(body: unknown): Promise<{
  status: number
  data: Record<string, unknown>
}> {
  const stream = Readable.from([Buffer.from(JSON.stringify(body))])
  const req = stream as unknown as IncomingMessage
  req.method = 'POST'
  req.url = '/cognitive/equilibrium'
  req.headers = { 'content-type': 'application/json' }

  let status = 200
  let responseData = ''
  const res = {
    statusCode: 200,
    setHeader: () => {},
    writeHead: (code: number) => {
      status = code
      return res
    },
    end: (chunk?: string | Buffer) => {
      if (chunk) responseData += chunk.toString()
    },
  } as unknown as ServerResponse

  await dispatch(req, res)
  return {
    // sendJson reports the status through writeHead, not through res.statusCode.
    status: status || (res as unknown as { statusCode: number }).statusCode,
    data: responseData ? (JSON.parse(responseData) as Record<string, unknown>) : {},
  }
}

describe('unknown session keys are rejected on every equilibrium host', () => {
  it('core schema: rejects the unknown key and names it', () => {
    const result = equilibriumSessionStateSchema.safeParse({
      ...validSessionState,
      [UNKNOWN_KEY]: true,
    })

    expect(result.success).toBe(false)
    if (!result.success) {
      const unrecognized = result.error.issues.filter((issue) => issue.code === 'unrecognized_keys')
      expect(unrecognized.length).toBeGreaterThan(0)
      expect(JSON.stringify(unrecognized)).toContain(UNKNOWN_KEY)
    }

    expect(equilibriumSessionStateSchema.safeParse(validSessionState).success).toBe(true)
  })

  it('headless route: answers 400 and names the key, and still answers 200 for a valid body', async () => {
    const rejected = await postEquilibrium({
      sessionState: { ...validSessionState, [UNKNOWN_KEY]: true },
    })

    expect(rejected.status).toBe(400)
    expect(rejected.data.error).toBe('Invalid request body')
    expect(JSON.stringify(rejected.data.detail)).toContain(UNKNOWN_KEY)

    const accepted = await postEquilibrium({ sessionState: validSessionState })

    expect(accepted.status).toBe(200)
    expect(accepted.data.ok).toBe(true)
    const evaluation = accepted.data.evaluation as { isEquilibriumAchieved: boolean }
    expect(evaluation.isEquilibriumAchieved).toBe(true)
  })

  it('MCP tool: its declared input shape rejects the unknown key and names it', () => {
    const tool = cognitiveTools.find((candidate) => candidate.name === 'reflective_equilibrium')
    expect(tool).toBeDefined()

    const argsSchema = z.object(tool!.inputSchema)

    const rejected = argsSchema.safeParse({
      suiteKey: 'distributed_consensus_wre',
      sessionState: { ...validSessionState, [UNKNOWN_KEY]: true },
    })

    expect(rejected.success).toBe(false)
    if (!rejected.success) {
      const unrecognized = rejected.error.issues.filter(
        (issue) => issue.code === 'unrecognized_keys',
      )
      expect(unrecognized.length).toBeGreaterThan(0)
      expect(JSON.stringify(unrecognized)).toContain(UNKNOWN_KEY)
    }

    expect(
      argsSchema.safeParse({
        suiteKey: 'distributed_consensus_wre',
        sessionState: validSessionState,
      }).success,
    ).toBe(true)
  })
})
