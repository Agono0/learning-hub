/**
 * The link builder's pure helpers (FPF-001 rules 1 and 2, FPF-003 rules 4 and
 * 6): which fields a link may fill, the switch's saved rules, and the shared
 * address the owner copies. Pure functions only, no rendering.
 */
import { describe, expect, it } from 'vitest'
import {
  buildPrefillLink,
  linkChoices,
  withPrefill,
  type EditorField,
  type SnapshotProperty,
} from '../src/lib/form-editor'

const properties: SnapshotProperty[] = [
  { id: 'p-name', name: 'Name', type: 'title', deletedAt: null },
  {
    id: 'p-track',
    name: 'Track',
    type: 'select',
    deletedAt: null,
    config: {
      options: [
        { id: 'opt-a', label: 'Track A' },
        { id: 'opt-b', label: 'Track B' },
      ],
    },
  },
  { id: 'p-file', name: 'Upload', type: 'file', deletedAt: null },
]

const field = (over: Partial<EditorField>): EditorField => ({
  id: 'f-1',
  propertyId: 'p-name',
  propertyType: 'title',
  label: 'Name',
  help: '',
  required: false,
  readOnly: false,
  rules: {},
  ...over,
})

describe('withPrefill (FPF-001 rule 1)', () => {
  it('sets the switch and keeps the other rules', () => {
    expect(withPrefill({ maxChars: 20, visibleWhen: { a: 1 } }, true)).toEqual({
      maxChars: 20,
      visibleWhen: { a: 1 },
      prefill: true,
    })
  })

  it('removes the key when the switch is off, so no stray allow-list entry stays', () => {
    expect(withPrefill({ prefill: true, maxChars: 5 }, false)).toEqual({ maxChars: 5 })
  })

  it('does not mutate the rules it was given', () => {
    const rules = { maxChars: 5 }
    withPrefill(rules, true)
    expect(rules).toEqual({ maxChars: 5 })
  })
})

describe('linkChoices (FPF-001 rule 1)', () => {
  it('offers only allow-listed fields of a fillable type, in form order', () => {
    const choices = linkChoices(
      [
        field({
          id: 'f-2',
          propertyId: 'p-track',
          propertyType: 'select',
          label: 'Track',
          rules: { prefill: true },
        }),
        field({ id: 'f-1', rules: { prefill: true } }),
        field({ id: 'f-3', rules: {} }),
        field({ id: 'f-4', propertyId: 'p-file', propertyType: 'file', rules: { prefill: true } }),
        field({ id: 'f-5', readOnly: true, rules: { prefill: true } }),
      ],
      properties,
    )
    expect(choices.map((c) => c.fieldId)).toEqual(['f-2', 'f-1'])
  })

  it('names choices by option id and label, read from the database property', () => {
    const [track] = linkChoices(
      [
        field({
          id: 'f-2',
          propertyId: 'p-track',
          propertyType: 'select',
          rules: { prefill: true },
        }),
      ],
      properties,
    )
    expect(track.options).toEqual([
      { id: 'opt-a', label: 'Track A' },
      { id: 'opt-b', label: 'Track B' },
    ])
  })

  it('gives an empty list when no field allows a link', () => {
    expect(linkChoices([field({})], properties)).toEqual([])
  })
})

describe('buildPrefillLink (FPF-001 rule 2)', () => {
  const base = 'https://hub.example/f?l=abc123'

  it('adds one prefill key per filled field, keyed by field id', () => {
    expect(buildPrefillLink(base, { 'f-1': 'Ada', 'f-2': 'opt-a' })).toBe(
      `${base}&prefill.f-1=Ada&prefill.f-2=opt-a`,
    )
  })

  it('encodes values once and leaves empty answers out', () => {
    const link = buildPrefillLink(base, { 'f-1': 'Ada & Co', 'f-2': '' })
    expect(link).toBe(`${base}&prefill.f-1=Ada+%26+Co`)
  })

  it('returns the bare public link when nothing is filled', () => {
    expect(buildPrefillLink(base, {})).toBe(base)
  })
})
