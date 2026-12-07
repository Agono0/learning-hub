import { describe, expect, it } from 'vitest'
import { z } from 'zod'
import { parsePartInstancePropsValue, readPartInstanceProps } from '../src/template-doc/parts'
import { parseTemplateItemPayloadValue } from '../src/template-package/channel-items'

// Oracles: the zod definitions this change removed, copied verbatim.
const nodeId = z.string().regex(/^[A-Za-z0-9_-]{21}$/)
const partInstancePropsSchemaOracle = z
  .object({
    ref: z.string().regex(/^[A-Za-z0-9_-]{1,40}$/),
    overrides: z.record(z.string(), z.record(z.string(), z.unknown())).default({}),
    slotFill: z.record(z.string(), z.array(nodeId)).default({}),
  })
  .strict()
const templateItemPayloadSchemaOracle = z.object({
  group: z.enum(['document', 'page']),
  pageId: z.string().min(1).optional(),
  data: z.record(z.string(), z.unknown()),
})

const NID = 'abcdefghijklmnopqrstu'
const PARTS_CASES: unknown[] = [
  {},
  null,
  undefined,
  'ref',
  42,
  [],
  { ref: 'x' },
  { ref: '' },
  { ref: 'a'.repeat(40) },
  { ref: 'a'.repeat(41) },
  { ref: 'bad ref' },
  { ref: 'ok', overrides: {} },
  { ref: 'ok', slotFill: {} },
  { ref: 'ok', overrides: { a: {} }, slotFill: {} },
  { ref: 'ok', overrides: { a: { b: 1, c: null } }, slotFill: { s: [NID] } },
  { ref: 'ok', overrides: { a: 'notanobject' } },
  { ref: 'ok', overrides: { a: null } },
  { ref: 'ok', overrides: { a: [] } },
  { ref: 'ok', slotFill: { s: ['short'] } },
  { ref: 'ok', slotFill: { s: [NID, 'short'] } },
  { ref: 'ok', slotFill: { s: NID } },
  { ref: 'ok', slotFill: { s: [] } },
  { ref: 'ok', slotFill: null },
  { ref: 'ok', overrides: null },
  { ref: 'ok', extra: 1 },
  { ref: 'ok', overrides: {}, slotFill: {}, __proto__x: true },
  { ref: 'ok', ref2: 'dup' },
  { ref: null },
  { overrides: {}, slotFill: {} },
]

const ITEM_CASES: unknown[] = [
  {},
  null,
  [],
  'x',
  { group: 'document' },
  { group: 'page' },
  { group: 'document', data: {} },
  { group: 'page', data: {}, pageId: 'p1' },
  { group: 'page', data: {}, pageId: '' },
  { group: 'page', data: {}, pageId: null },
  { group: 'page', data: {}, pageId: 3 },
  { group: 'other', data: {} },
  { group: 'document', data: null },
  { group: 'document', data: [] },
  { group: 'document', data: { a: 1, b: { c: 2 } } },
  { group: 'document', data: {}, extra: 'dropped' },
  { group: 'document', data: {}, pageId: undefined },
]

describe('partInstancePropsSchema conversion', () => {
  it.each(PARTS_CASES.map((c) => [JSON.stringify(c) ?? String(c), c] as const))(
    'agrees with the zod oracle on %s',
    (_label, input) => {
      const oracle = partInstancePropsSchemaOracle.safeParse(input)
      const ours = parsePartInstancePropsValue(input)
      expect(ours !== null).toBe(oracle.success)
      if (oracle.success) expect(ours).toEqual(oracle.data)
    },
  )

  it('rejects unknown keys, because the schema was .strict()', () => {
    expect(partInstancePropsSchemaOracle.safeParse({ ref: 'ok', nope: 1 }).success).toBe(false)
    expect(parsePartInstancePropsValue({ ref: 'ok', nope: 1 })).toBeNull()
    expect(
      readPartInstanceProps({ ref: 'ok', nope: 1 } as unknown as Parameters<
        typeof readPartInstanceProps
      >[0]),
    ).toBeNull()
  })

  it('keeps .default({}) for overrides and slotFill', () => {
    expect(parsePartInstancePropsValue({ ref: 'ok' })).toEqual({
      ref: 'ok',
      overrides: {},
      slotFill: {},
    })
  })
})

describe('TemplateItemPayloadSchema conversion', () => {
  it.each(ITEM_CASES.map((c) => [JSON.stringify(c) ?? String(c), c] as const))(
    'agrees with the zod oracle on %s',
    (_label, input) => {
      const oracle = templateItemPayloadSchemaOracle.safeParse(input)
      const ours = parseTemplateItemPayloadValue(input)
      expect(ours !== null).toBe(oracle.success)
      if (oracle.success) expect(ours).toEqual(oracle.data)
    },
  )

  it('drops unknown keys, because the schema was not strict', () => {
    expect(parseTemplateItemPayloadValue({ group: 'document', data: {}, extra: 1 })).toEqual({
      group: 'document',
      data: {},
    })
  })
})
