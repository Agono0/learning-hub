import { describe, expect, it } from 'vitest'
import { z } from 'zod'
import { PERMISSION_DECISIONS, PERMISSION_IDS, PERMISSION_STATUSES } from '../src/permissions'
import type { PermissionId } from '../src/permissions'
import {
  emptyPermissionPrefs,
  parsePermissionPrefs,
  permissionDecisionSchema,
  permissionIdSchema,
  permissionPromptPrefsSchema,
  permissionSnapshotSchema,
  permissionStatusSchema,
  validatePermissionPromptPrefs,
} from '../src/permissions/permissions.schema'

// Oracles: the five zod definitions this change removed, copied verbatim, plus the
// `pickKnown` their transforms called (the module no longer exports it).
function pickKnown<V>(raw: Record<string, V>): Partial<Record<PermissionId, V>> {
  const clean: Partial<Record<PermissionId, V>> = {}
  for (const id of PERMISSION_IDS) {
    const value = raw[id]
    if (value !== undefined) clean[id] = value
  }
  return clean
}

const permissionIdSchemaOracle = z.enum(PERMISSION_IDS)
const permissionStatusSchemaOracle = z.enum(PERMISSION_STATUSES)
const permissionDecisionSchemaOracle = z.enum(PERMISSION_DECISIONS)
const permissionSnapshotSchemaOracle = z
  .record(z.string(), permissionStatusSchemaOracle)
  .transform(pickKnown)
const permissionPromptPrefsSchemaOracle = z.object({
  decisions: z.record(z.string(), permissionDecisionSchemaOracle).transform(pickKnown).default({}),
  lastAskedAt: z.record(z.string(), z.string()).transform(pickKnown).default({}),
  claims: z.record(z.string(), z.string()).transform(pickKnown).default({}),
})

const KNOWN = PERMISSION_IDS[0]
const ISO = '2026-01-01T00:00:00.000Z'

const SCALARS: unknown[] = [null, undefined, 'garbage', 42, [], {}, true, ['notifications']]

const PREFS_CASES: unknown[] = [
  ...SCALARS,
  { decisions: {} },
  { decisions: { [KNOWN]: 'never' } },
  { decisions: { [KNOWN]: 'later', weird_id: 'never' } },
  { decisions: { [KNOWN]: 'bogus' } },
  { decisions: { [KNOWN]: null } },
  { decisions: null },
  { decisions: [] },
  { lastAskedAt: { [KNOWN]: ISO } },
  { lastAskedAt: { [KNOWN]: 5 } },
  { lastAskedAt: { weird_id: ISO } },
  { lastAskedAt: null },
  { claims: { [KNOWN]: ISO } },
  { claims: { weird_id: ISO } },
  { claims: { [KNOWN]: null } },
  { claims: null },
  { claims: {} },
  { decisions: { [KNOWN]: 'never' }, lastAskedAt: { [KNOWN]: ISO }, claims: { [KNOWN]: ISO } },
  { decisions: {}, lastAskedAt: {}, claims: {}, extra: 'dropped' },
  { claims: { [KNOWN]: ISO }, decisions: { [KNOWN]: 'bogus' } },
  { claims: { [KNOWN]: ISO }, lastAskedAt: { [KNOWN]: 7 } },
]

const SNAPSHOT_CASES: unknown[] = [
  ...SCALARS,
  { [KNOWN]: 'granted' },
  { [KNOWN]: 'bogus' },
  { weird_id: 'granted' },
  { [KNOWN]: 'granted', weird_id: 'bogus' },
  { [KNOWN]: null },
]

const label = (v: unknown) => {
  try {
    return JSON.stringify(v) ?? String(v)
  } catch {
    return String(v)
  }
}

describe('permission enums', () => {
  it.each([...SCALARS, ...PERMISSION_IDS].map((v) => [label(v), v] as const))(
    'agrees with the zod oracle on %s',
    (_l, input) => {
      const oracle = permissionIdSchemaOracle.safeParse(input)
      const ours = permissionIdSchema.safeParse(input)
      expect(ours.success).toBe(oracle.success)
      if (oracle.success) expect(ours).toEqual({ success: true, data: oracle.data })
      expect(permissionStatusSchema.safeParse(input).success).toBe(
        permissionStatusSchemaOracle.safeParse(input).success,
      )
      expect(permissionDecisionSchema.safeParse(input).success).toBe(
        permissionDecisionSchemaOracle.safeParse(input).success,
      )
    },
  )
})

describe('permissionSnapshotSchema conversion', () => {
  it.each(SNAPSHOT_CASES.map((v) => [label(v), v] as const))(
    'agrees with the zod oracle on %s',
    (_l, input) => {
      const oracle = permissionSnapshotSchemaOracle.safeParse(input)
      const ours = permissionSnapshotSchema.safeParse(input)
      expect(ours.success).toBe(oracle.success)
      if (oracle.success) expect((ours as { data: unknown }).data).toEqual(oracle.data)
    },
  )
})

describe('permissionPromptPrefsSchema conversion', () => {
  it.each(PREFS_CASES.map((v) => [label(v), v] as const))(
    'agrees with the zod oracle on %s',
    (_l, input) => {
      const oracle = permissionPromptPrefsSchemaOracle.safeParse(input)
      const ours = permissionPromptPrefsSchema.safeParse(input)
      expect(ours.success).toBe(oracle.success)
      if (oracle.success) expect((ours as { data: unknown }).data).toEqual(oracle.data)
    },
  )

  it('keeps a claim as a claim, never as a decision', () => {
    const parsed = validatePermissionPromptPrefs({ claims: { [KNOWN]: ISO } })
    if (!('data' in parsed)) throw new Error('expected a parsed prefs object')
    expect(parsed.data.claims).toEqual({ [KNOWN]: ISO })
    expect(parsed.data.decisions).toEqual({})
    expect(parsed.data.lastAskedAt).toEqual({})
  })

  it('keeps a decision and a claim for the same permission side by side', () => {
    const parsed = parsePermissionPrefs({
      decisions: { [KNOWN]: 'never' },
      claims: { [KNOWN]: ISO },
    })
    expect(parsed.decisions[KNOWN]).toBe('never')
    expect(parsed.claims?.[KNOWN]).toBe(ISO)
  })

  it('distinguishes "they said yes" from "never asked" after a round trip', () => {
    const claimed = parsePermissionPrefs({ claims: { [KNOWN]: ISO } })
    const never = parsePermissionPrefs(null)
    expect(claimed.claims?.[KNOWN]).toBe(ISO)
    expect(never.claims).toEqual({})
    expect(never.claims?.[KNOWN]).toBeUndefined()
  })

  it('returns the complete empty default, claims included, when the store is corrupt', () => {
    const empty = parsePermissionPrefs('garbage')
    expect(empty).toEqual({ decisions: {}, lastAskedAt: {}, claims: {} })
    expect(empty).toEqual(emptyPermissionPrefs())
    expect('claims' in empty).toBe(true)
  })

  it('drops unknown ids from every map and rejects a bad value in any of them', () => {
    expect(parsePermissionPrefs({ claims: { weird_id: ISO } }).claims).toEqual({})
    expect(parsePermissionPrefs({ claims: { [KNOWN]: 5 } })).toEqual(emptyPermissionPrefs())
    expect(parsePermissionPrefs({ decisions: { [KNOWN]: 'bogus' } })).toEqual(
      emptyPermissionPrefs(),
    )
    // One bad field wipes the whole object rather than keeping the good fields.
    expect(
      parsePermissionPrefs({ decisions: { [KNOWN]: 'never' }, claims: { [KNOWN]: 5 } }),
    ).toEqual(emptyPermissionPrefs())
  })

  it('drops unknown top-level keys, because the object was not strict', () => {
    expect(parsePermissionPrefs({ decisions: {}, extra: 1 })).toEqual({
      decisions: {},
      lastAskedAt: {},
      claims: {},
    })
  })
})
