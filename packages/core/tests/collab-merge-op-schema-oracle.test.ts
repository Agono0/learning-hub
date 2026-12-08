/**
 * Differential oracle for the collab-merge op validators.
 *
 * The zod schemas below are the ones `packages/core/src/collab-merge/op-schema.ts` used to export,
 * kept here verbatim as the reference implementation. Every object in them was `.strict()`, so a
 * peer's unknown key has to be refused with the same message, and `readJson` turns these issues
 * into the detail a client sees. When the last zod import leaves `packages/core/src`, this file
 * and its schemas retire with it.
 */
import { describe, expect, it } from 'vitest'
import { z } from 'zod'
import { MAX_OPS_PER_REQUEST, opSchema, opsBatchSchema } from '../src/collab-merge/op-schema'

const replicaId = z.string().min(1).max(128)
const elemId = z
  .object({ c: z.number().int().min(1).max(Number.MAX_SAFE_INTEGER), r: replicaId })
  .strict()
const blockId = z.string().min(1).max(128)
const oneChar = z
  .string()
  .min(1)
  .max(2)
  .refine((s) => Array.from(s).length === 1, 'one character')

const oracleOp = z.discriminatedUnion('k', [
  z.object({ k: z.literal('bi'), id: elemId, after: elemId.nullable(), block: blockId }).strict(),
  z.object({ k: z.literal('bd'), id: elemId }).strict(),
  z
    .object({
      k: z.literal('ti'),
      block: blockId,
      id: elemId,
      after: elemId.nullable(),
      ch: oneChar,
    })
    .strict(),
  z.object({ k: z.literal('td'), block: blockId, id: elemId }).strict(),
])

const oracleBatch = z
  .object({
    pageId: z.string().min(1).max(128),
    replica: replicaId,
    ops: z.array(oracleOp).min(1).max(MAX_OPS_PER_REQUEST),
  })
  .strict()

const ID = { c: 3, r: 'replica-a' }
const AFTER = { c: 2, r: 'replica-b' }

const OP_CASES: { label: string; input: unknown }[] = [
  { label: 'bi', input: { k: 'bi', id: ID, after: AFTER, block: 'block-1' } },
  { label: 'bi with null after', input: { k: 'bi', id: ID, after: null, block: 'block-1' } },
  { label: 'bi unknown key', input: { k: 'bi', id: ID, after: null, block: 'b', extra: 1 } },
  { label: 'bi two unknown keys', input: { k: 'bi', id: ID, after: null, block: 'b', x: 1, y: 2 } },
  {
    label: 'bi elem id unknown key',
    input: { k: 'bi', id: { ...ID, z: 1 }, after: null, block: 'b' },
  },
  { label: 'bi zero counter', input: { k: 'bi', id: { c: 0, r: 'a' }, after: null, block: 'b' } },
  {
    label: 'bi fractional counter',
    input: { k: 'bi', id: { c: 1.5, r: 'a' }, after: null, block: 'b' },
  },
  { label: 'bi empty replica', input: { k: 'bi', id: { c: 1, r: '' }, after: null, block: 'b' } },
  { label: 'bi missing after', input: { k: 'bi', id: ID, block: 'b' } },
  { label: 'bi empty block', input: { k: 'bi', id: ID, after: null, block: '' } },
  { label: 'bd', input: { k: 'bd', id: ID } },
  { label: 'bd unknown key', input: { k: 'bd', id: ID, block: 'b' } },
  { label: 'ti', input: { k: 'ti', block: 'b', id: ID, after: AFTER, ch: 'a' } },
  { label: 'ti one emoji', input: { k: 'ti', block: 'b', id: ID, after: null, ch: '😀' } },
  { label: 'ti two characters', input: { k: 'ti', block: 'b', id: ID, after: null, ch: 'ab' } },
  { label: 'ti empty character', input: { k: 'ti', block: 'b', id: ID, after: null, ch: '' } },
  { label: 'ti three characters', input: { k: 'ti', block: 'b', id: ID, after: null, ch: 'abc' } },
  { label: 'ti missing ch', input: { k: 'ti', block: 'b', id: ID, after: null } },
  {
    label: 'ti unknown key',
    input: { k: 'ti', block: 'b', id: ID, after: null, ch: 'a', extra: 1 },
  },
  { label: 'td', input: { k: 'td', block: 'b', id: ID } },
  { label: 'td missing block', input: { k: 'td', id: ID } },
  { label: 'td unknown key', input: { k: 'td', block: 'b', id: ID, extra: 1 } },
  { label: 'unknown kind', input: { k: 'xx', id: ID } },
  { label: 'missing kind', input: { id: ID } },
  { label: 'kind not a string', input: { k: 3 } },
  { label: 'not an object', input: 7 },
  { label: 'null', input: null },
  { label: 'array', input: [] },
]

const BATCH_CASES: { label: string; input: unknown }[] = [
  {
    label: 'one op',
    input: { pageId: 'page-1', replica: 'replica-a', ops: [{ k: 'bd', id: ID }] },
  },
  {
    label: 'several ops',
    input: {
      pageId: 'page-1',
      replica: 'replica-a',
      ops: [
        { k: 'bi', id: ID, after: null, block: 'b' },
        { k: 'ti', block: 'b', id: AFTER, after: ID, ch: 'x' },
        { k: 'td', block: 'b', id: ID },
      ],
    },
  },
  { label: 'empty ops', input: { pageId: 'p', replica: 'r', ops: [] } },
  { label: 'ops not an array', input: { pageId: 'p', replica: 'r', ops: {} } },
  {
    label: 'bad op inside',
    input: { pageId: 'p', replica: 'r', ops: [{ k: 'bd', id: { c: 0, r: 'x' } }] },
  },
  {
    label: 'unknown key on the batch',
    input: { pageId: 'p', replica: 'r', ops: [{ k: 'bd', id: ID }], extra: true },
  },
  { label: 'empty page id', input: { pageId: '', replica: 'r', ops: [{ k: 'bd', id: ID }] } },
  { label: 'missing replica', input: { pageId: 'p', ops: [{ k: 'bd', id: ID }] } },
  {
    label: 'too many ops',
    input: {
      pageId: 'p',
      replica: 'r',
      ops: Array.from({ length: MAX_OPS_PER_REQUEST + 1 }, () => ({ k: 'bd', id: ID })),
    },
  },
  { label: 'not an object', input: 'batch' },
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

compare('opSchema', oracleOp, opSchema, OP_CASES)
compare('opsBatchSchema', oracleBatch, opsBatchSchema, BATCH_CASES)

describe('parse answers the oracle data', () => {
  it('opSchema.parse', () => {
    for (const { label, input } of OP_CASES) {
      const expected = oracleOp.safeParse(input)
      if (!expected.success) continue
      expect({ label, data: opSchema.parse(input) }).toEqual({ label, data: expected.data })
    }
  })

  it('opsBatchSchema.parse', () => {
    for (const { label, input } of BATCH_CASES) {
      const expected = oracleBatch.safeParse(input)
      if (!expected.success) continue
      expect({ label, data: opsBatchSchema.parse(input) }).toEqual({ label, data: expected.data })
    }
  })

  it('parse throws exactly where the oracle refuses', () => {
    for (const { label, input } of OP_CASES) {
      const refuses = !oracleOp.safeParse(input).success
      let threw = false
      try {
        opSchema.parse(input)
      } catch {
        threw = true
      }
      expect({ label, threw }).toEqual({ label, threw: refuses })
    }
  })
})
