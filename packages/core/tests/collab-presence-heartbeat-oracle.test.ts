/**
 * Differential oracle for the presence heartbeat validators.
 *
 * The zod schemas below are the ones `packages/core/src/collab-presence/state.ts` used to export,
 * kept here verbatim as the reference implementation. The heartbeat is a `.strict()` wire body -
 * `apps/web/src/server/handlers/collab/presence/route.ts` parses it through `readJson`, so an
 * unknown key such as `userId` must be refused with the same message a client sees. When the last
 * zod import leaves `packages/core/src`, this file and its schemas retire with it.
 */
import { describe, expect, it } from 'vitest'
import { z } from 'zod'
import {
  PRESENCE_STATES,
  REPORTABLE_STATES,
  heartbeatSchema,
  presenceStateSchema,
} from '../src/collab-presence/state'

const oracleState = z.enum(PRESENCE_STATES)

const idSchema = z.string().min(1).max(128)

const oracleHeartbeat = z
  .object({
    pageId: idSchema,
    deviceId: idSchema,
    tabId: idSchema,
    state: z.enum(REPORTABLE_STATES),
    cursor: z
      .object({
        blockId: idSchema,
        anchor: z.number().int().min(0).max(1_000_000),
        head: z.number().int().min(0).max(1_000_000),
      })
      .nullable()
      .optional(),
  })
  .strict()

const OK = { pageId: 'page-1', deviceId: 'dev-1', tabId: 'tab-1', state: 'active' }

const STATE_CASES: { label: string; input: unknown }[] = [
  { label: 'active', input: 'active' },
  { label: 'invisible', input: 'invisible' },
  { label: 'offline is a presence state', input: 'offline' },
  { label: 'unknown state', input: 'busy' },
  { label: 'not a string', input: 3 },
  { label: 'null', input: null },
]

const HEARTBEAT_CASES: { label: string; input: unknown }[] = [
  { label: 'minimal heartbeat', input: OK },
  { label: 'every reportable state', input: { ...OK, state: 'editing' } },
  {
    label: 'with a cursor',
    input: { ...OK, cursor: { blockId: 'block-1', anchor: 0, head: 1_000_000 } },
  },
  { label: 'cursor null', input: { ...OK, cursor: null } },
  { label: 'cursor not an object', input: { ...OK, cursor: 5 } },
  {
    label: 'cursor unknown key',
    input: { ...OK, cursor: { blockId: 'b', anchor: 0, head: 0, x: 1 } },
  },
  {
    label: 'cursor anchor too large',
    input: { ...OK, cursor: { blockId: 'b', anchor: 1_000_001, head: 0 } },
  },
  {
    label: 'cursor anchor negative',
    input: { ...OK, cursor: { blockId: 'b', anchor: -1, head: 0 } },
  },
  {
    label: 'cursor anchor fractional',
    input: { ...OK, cursor: { blockId: 'b', anchor: 0.5, head: 0 } },
  },
  { label: 'cursor missing head', input: { ...OK, cursor: { blockId: 'b', anchor: 0 } } },
  { label: 'offline may not be reported', input: { ...OK, state: 'offline' } },
  { label: 'unknown state', input: { ...OK, state: 'busy' } },
  { label: 'a userId is refused', input: { ...OK, userId: 'someone' } },
  { label: 'two unknown keys', input: { ...OK, userId: 'someone', extra: 1 } },
  { label: 'empty page id', input: { ...OK, pageId: '' } },
  { label: 'page id too long', input: { ...OK, pageId: 'x'.repeat(129) } },
  { label: 'missing tab id', input: { pageId: 'p', deviceId: 'd', state: 'active' } },
  { label: 'device id wrong type', input: { ...OK, deviceId: 5 } },
  { label: 'not an object', input: 'heartbeat' },
  { label: 'null', input: null },
]

type IssueLike = { path: readonly PropertyKey[]; message: string }
type Answer = { success: true; data: unknown } | { success: false; issues: IssueLike[] }

interface SchemaLike {
  safeParse(
    raw: unknown,
  ): { success: true; data: unknown } | { success: false; error: { issues: readonly IssueLike[] } }
}

interface ValidatorLike extends SchemaLike {
  parse(raw: unknown): unknown
}

const answer = (schema: SchemaLike, input: unknown): Answer => {
  const parsed = schema.safeParse(input)
  return parsed.success
    ? { success: true, data: parsed.data }
    : {
        success: false,
        issues: parsed.error.issues.map((i) => ({ path: [...i.path], message: i.message })),
      }
}

const compare = (
  name: string,
  oracle: SchemaLike,
  ours: ValidatorLike,
  cases: { label: string; input: unknown }[],
) => {
  describe(`${name}: the validator answers what zod answered`, () => {
    for (const { label, input } of cases) {
      it(label, () => {
        expect(answer(ours, input)).toEqual(answer(oracle, input))
      })
    }
  })
}

compare('presenceStateSchema', oracleState, presenceStateSchema, STATE_CASES)
compare('heartbeatSchema', oracleHeartbeat, heartbeatSchema, HEARTBEAT_CASES)

describe('parse answers the oracle data', () => {
  it('heartbeatSchema.parse', () => {
    for (const { label, input } of HEARTBEAT_CASES) {
      const expected = oracleHeartbeat.safeParse(input)
      if (!expected.success) continue
      expect({ label, data: heartbeatSchema.parse(input) }).toEqual({ label, data: expected.data })
    }
  })

  it('presenceStateSchema.parse', () => {
    for (const { label, input } of STATE_CASES) {
      const expected = oracleState.safeParse(input)
      if (!expected.success) continue
      expect({ label, data: presenceStateSchema.parse(input) }).toEqual({
        label,
        data: expected.data,
      })
    }
  })
})
