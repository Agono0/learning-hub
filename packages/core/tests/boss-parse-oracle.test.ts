/**
 * Oracle for the boss battle state validator that stopped being zod.
 *
 * The zod schema is kept here verbatim as it stood on `main`, and every case is put through both
 * implementations: the same input must be accepted or refused, a refusal must name the same fields
 * in the same order, and an accepted input must produce the same object. Message text is not
 * asserted - only that each issue carries one - so the comparison is about behaviour, not wording.
 */
import { describe, expect, it } from 'vitest'
import { z } from 'zod'

import { bossBattleStateSchema } from '../src/boss/index'

const zodBossState = z.object({
  id: z.number().optional(),
  bossKey: z.string(),
  currentHp: z.number(),
  maxHp: z.number(),
  playerHp: z.number(),
  status: z.enum(['active', 'victory', 'defeat']),
})

const state = {
  id: 12,
  bossKey: 'chronos',
  currentHp: 140,
  maxHp: 200,
  playerHp: 80,
  status: 'active' as const,
}

interface Outcome {
  ok: boolean
  data?: unknown
  paths?: string[]
  messages?: string[]
}

type SchemaLike = {
  safeParse(raw: unknown): {
    success: boolean
    data?: unknown
    error?: { issues: readonly { path: readonly PropertyKey[]; message: string }[] }
  }
}

function outcome(schema: SchemaLike, raw: unknown): Outcome {
  const parsed = schema.safeParse(raw)
  if (parsed.success) return { ok: true, data: parsed.data }
  const issues = parsed.error?.issues ?? []
  return {
    ok: false,
    paths: issues.map((issue) => issue.path.join('.')),
    messages: issues.map((issue) => issue.message),
  }
}

const cases: [string, unknown][] = [
  ['a battle in progress', state],
  ['a state with no id', { ...state, id: undefined }],
  ['an explicit null id', { ...state, id: null }],
  ['a NaN id', { ...state, id: Number.NaN }],
  ['a string id', { ...state, id: '12' }],
  ['a missing boss key', { ...state, bossKey: undefined }],
  ['a numeric boss key', { ...state, bossKey: 7 }],
  ['an empty boss key', { ...state, bossKey: '' }],
  ['hit points below zero', { ...state, currentHp: -20 }],
  ['an infinite max', { ...state, maxHp: Number.POSITIVE_INFINITY }],
  ['a NaN player hp', { ...state, playerHp: Number.NaN }],
  ['an unknown status', { ...state, status: 'paused' }],
  ['a missing status', { ...state, status: undefined }],
  ['an unknown key', { ...state, tampered: true }],
  ['an array', [state]],
  ['a bare string', 'chronos'],
  ['null', null],
]

describe('boss battle state oracle', () => {
  for (const [name, raw] of cases) {
    it(`agrees with zod on ${name}`, () => {
      const expected = outcome(zodBossState, raw)
      const actual = outcome(bossBattleStateSchema, raw)
      expect({ ok: actual.ok, paths: actual.paths }).toEqual({
        ok: expected.ok,
        paths: expected.paths,
      })
      if (expected.ok) {
        expect(actual.data).toEqual(expected.data)
      } else {
        for (const message of actual.messages ?? []) expect(message.length).toBeGreaterThan(0)
      }
    })
  }

  it('drops an unknown key instead of carrying it', () => {
    const parsed = bossBattleStateSchema.parse({ ...state, tampered: true })
    expect(Object.keys(parsed).sort()).toEqual([
      'bossKey',
      'currentHp',
      'id',
      'maxHp',
      'playerHp',
      'status',
    ])
  })

  it('leaves an absent id out of the parsed object', () => {
    const parsed = bossBattleStateSchema.parse({ ...state, id: undefined })
    expect('id' in parsed).toBe(false)
  })
})
