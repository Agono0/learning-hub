/**
 * Differential oracle for the untested-material wire validators.
 *
 * The zod schemas below are the ones `packages/core/src/retrieval.ts` used to export, kept here
 * verbatim as the reference. `apps/web/src/server/handlers/insights/untested/route.ts` validates
 * its response with them before returning, so the messages are what a failing request reports.
 * When the last zod import leaves `packages/core/src`, this file and its schemas retire with it.
 */
import { describe, expect, it } from 'vitest'
import { z } from 'zod'
import { untestedMaterialItemSchema, untestedMaterialResponseSchema } from '../src/retrieval'

const oracleItem = z.object({
  kind: z.enum(['source', 'note']),
  id: z.number().int().positive(),
  title: z.string().min(1),
  lastOpenedAt: z.string().nullable(),
  excerpt: z.string(),
  href: z.string().min(1),
})

const oracleResponse = z.object({
  items: z.array(oracleItem),
  notesExcluded: z.boolean().default(false),
})

const ITEM = {
  kind: 'source',
  id: 4,
  title: 'A source',
  lastOpenedAt: null,
  excerpt: 'text',
  href: '/library/4',
}

const ITEM_CASES: { label: string; input: unknown }[] = [
  { label: 'a source row', input: ITEM },
  { label: 'a note row with a date', input: { ...ITEM, kind: 'note', lastOpenedAt: '2026-12-01' } },
  { label: 'unknown keys dropped', input: { ...ITEM, extra: 1 } },
  { label: 'unknown kind', input: { ...ITEM, kind: 'deck' } },
  { label: 'zero id', input: { ...ITEM, id: 0 } },
  { label: 'negative id', input: { ...ITEM, id: -3 } },
  { label: 'fractional id', input: { ...ITEM, id: 1.5 } },
  { label: 'id as a string', input: { ...ITEM, id: '4' } },
  { label: 'empty title', input: { ...ITEM, title: '' } },
  { label: 'missing lastOpenedAt', input: { ...ITEM, lastOpenedAt: undefined } },
  { label: 'lastOpenedAt wrong type', input: { ...ITEM, lastOpenedAt: 5 } },
  { label: 'excerpt wrong type', input: { ...ITEM, excerpt: null } },
  { label: 'empty href', input: { ...ITEM, href: '' } },
  { label: 'not an object', input: 'row' },
]

const RESPONSE_CASES: { label: string; input: unknown }[] = [
  { label: 'two rows', input: { items: [ITEM, { ...ITEM, kind: 'note' }] } },
  { label: 'notesExcluded defaults to false', input: { items: [ITEM] } },
  { label: 'notesExcluded set', input: { items: [], notesExcluded: true } },
  { label: 'empty items', input: { items: [] } },
  { label: 'items not an array', input: { items: {} } },
  { label: 'a bad row inside', input: { items: [ITEM, { ...ITEM, id: 0 }] } },
  { label: 'notesExcluded wrong type', input: { items: [], notesExcluded: 'yes' } },
  { label: 'unknown key dropped', input: { items: [], extra: 1 } },
  { label: 'not an object', input: [] },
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

compare('untestedMaterialItemSchema', oracleItem, untestedMaterialItemSchema, ITEM_CASES)
compare(
  'untestedMaterialResponseSchema',
  oracleResponse,
  untestedMaterialResponseSchema,
  RESPONSE_CASES,
)

describe('parse answers the oracle data', () => {
  it('both validators, every valid case', () => {
    const pairs: [string, SchemaLike, ValidatorLike, { label: string; input: unknown }[]][] = [
      ['item', oracleItem, untestedMaterialItemSchema, ITEM_CASES],
      ['response', oracleResponse, untestedMaterialResponseSchema, RESPONSE_CASES],
    ]
    for (const [name, oracle, ours, cases] of pairs) {
      for (const { label, input } of cases) {
        const expected = oracle.safeParse(input)
        if (!expected.success) continue
        expect({ name, label, data: ours.parse(input) }).toEqual({
          name,
          label,
          data: expected.data,
        })
      }
    }
  })
})
