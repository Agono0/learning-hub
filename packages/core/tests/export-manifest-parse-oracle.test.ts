import { describe, expect, it } from 'vitest'
import { z } from 'zod'
import {
  NOTES_ARCHIVE_FORMAT,
  NOTES_ARCHIVE_FORMAT_VERSION,
  checkExportManifest,
  validateExportManifest,
} from '../src/export/manifest'

// Oracle: the zod definition this change removed, copied verbatim.
const manifestSchemaOracle = z.object({
  format: z.literal(NOTES_ARCHIVE_FORMAT),
  formatVersion: z.number().int().nonnegative(),
  appVersion: z.string(),
  exportedAt: z.string(),
  scope: z.object({
    kind: z.enum(['workspace', 'note']),
    noteId: z.number().int().positive().optional(),
    title: z.string().optional(),
  }),
  requestedBy: z.string(),
  included: z.array(
    z.object({ type: z.string(), count: z.number().int().nonnegative(), hash: z.string() }),
  ),
  excluded: z.array(z.object({ type: z.string(), reason: z.string() })),
  attachments: z.array(
    z.object({ path: z.string(), byteSize: z.number().int().nonnegative(), hash: z.string() }),
  ),
  partial: z.boolean(),
  notes: z.string().optional(),
})

const BASE = {
  format: NOTES_ARCHIVE_FORMAT,
  formatVersion: 1,
  appVersion: '1.0.0',
  exportedAt: '2026-01-01T00:00:00Z',
  scope: { kind: 'workspace' },
  requestedBy: 'u1',
  included: [{ type: 'notes', count: 1, hash: 'h' }],
  excluded: [],
  attachments: [],
  partial: false,
}

const withPatch = (patch: Record<string, unknown>): unknown => ({ ...BASE, ...patch })
const without = (key: string): unknown => {
  const copy: Record<string, unknown> = { ...BASE }
  delete copy[key]
  return copy
}

const CASES: unknown[] = [
  undefined,
  null,
  'x',
  42,
  [],
  {},
  BASE,
  withPatch({ notes: 'why' }),
  withPatch({ scope: { kind: 'note', noteId: 5, title: 't' } }),
  withPatch({ scope: { kind: 'note' } }),
  withPatch({ extra: 1 }),
  withPatch({ format: 'other' }),
  without('format'),
  withPatch({ formatVersion: -1 }),
  withPatch({ formatVersion: 1.5 }),
  withPatch({ formatVersion: '1' }),
  withPatch({ formatVersion: NaN }),
  withPatch({ formatVersion: Infinity }),
  without('formatVersion'),
  withPatch({ appVersion: 1 }),
  without('exportedAt'),
  without('scope'),
  withPatch({ scope: 'workspace' }),
  withPatch({ scope: {} }),
  withPatch({ scope: { kind: 'page' } }),
  withPatch({ scope: { kind: 'note', noteId: 0 } }),
  withPatch({ scope: { kind: 'note', noteId: -3 } }),
  withPatch({ scope: { kind: 'note', noteId: 1.5 } }),
  withPatch({ scope: { kind: 'note', noteId: '5' } }),
  withPatch({ scope: { kind: 'note', title: 7 } }),
  withPatch({ scope: { kind: 'note', x: 1 } }),
  without('requestedBy'),
  without('included'),
  withPatch({ included: {} }),
  withPatch({ included: [{ type: 'a', count: -1, hash: 'h' }] }),
  withPatch({ included: [{ type: 'a', count: 1.5, hash: 'h' }] }),
  withPatch({ included: [{ type: 'a', count: '1', hash: 'h' }] }),
  withPatch({ included: [{ type: 'a', count: 1 }] }),
  withPatch({ included: [{ type: 'a', count: 1, hash: 'h', x: 1 }] }),
  withPatch({ included: ['a'] }),
  withPatch({ excluded: [{ type: 'a' }] }),
  withPatch({ attachments: [{ path: 'p', byteSize: -2, hash: 'h' }] }),
  withPatch({ attachments: [{ path: 'p', byteSize: 0, hash: 'h' }] }),
  withPatch({ attachments: [{ path: 'p', byteSize: 1.5, hash: 'h' }] }),
  withPatch({ partial: 'no' }),
  without('partial'),
  withPatch({ notes: 3 }),
  {
    format: 'x',
    formatVersion: 1.5,
    scope: { kind: 'q' },
    included: [{ type: 1, count: -1 }],
  },
]

describe('manifestSchema conversion', () => {
  it.each(CASES.map((c, i) => [`case ${i}: ${JSON.stringify(c) ?? String(c)}`, c] as const))(
    'agrees with the zod oracle on %s',
    (_label, input) => {
      const oracle = manifestSchemaOracle.safeParse(input)
      const ours = validateExportManifest(input)
      expect('issues' in ours).toBe(!oracle.success)
      if (oracle.success) {
        expect(ours).toEqual({ data: oracle.data })
      } else {
        const issues = (ours as { issues: { path: (string | number)[]; message: string }[] }).issues
        expect(issues.map((i) => ({ path: i.path, message: i.message }))).toEqual(
          oracle.error.issues.map((i) => ({ path: i.path, message: i.message })),
        )
      }
    },
  )

  it('drops unknown keys, because the object was not .strict()', () => {
    expect(validateExportManifest({ ...BASE, extra: 1, scope: { kind: 'note', x: 1 } })).toEqual({
      data: { ...BASE, scope: { kind: 'note' } },
    })
  })

  it('keeps the invalid-manifest message the reader renders', () => {
    const checked = checkExportManifest(withPatch({ format: 'other' }))
    expect(checked).toEqual({
      ok: false,
      code: 'invalid',
      message: `manifest is not a ${NOTES_ARCHIVE_FORMAT} document: format: Invalid input: expected "${NOTES_ARCHIVE_FORMAT}"`,
    })
  })

  it('refuses a newer format version, naming both versions', () => {
    const checked = checkExportManifest(
      withPatch({ formatVersion: NOTES_ARCHIVE_FORMAT_VERSION + 1 }),
    )
    expect(checked).toEqual({
      ok: false,
      code: 'newer-version',
      message: `archive format version ${
        NOTES_ARCHIVE_FORMAT_VERSION + 1
      } is newer than this app supports (${NOTES_ARCHIVE_FORMAT_VERSION}); update the app to import it`,
    })
  })
})
