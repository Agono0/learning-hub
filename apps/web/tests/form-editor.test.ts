/**
 * Pure helpers behind the field editor, the response inbox and the Arabic
 * public page words (FFM-002, FFM-004, FRS-002).
 */
import { describe, expect, it } from 'vitest'
import {
  availableProperties,
  displayValue,
  healthNote,
  inputsFromRules,
  moveId,
  rulesFromInputs,
  EMPTY_RULE_INPUTS,
  type SnapshotProperty,
} from '../src/lib/form-editor'
import { formStrings } from '../src/lib/form-strings'
import { uploadReducer, type UploadItem } from '../src/lib/form-fill'

const props: SnapshotProperty[] = [
  { id: 'p1', name: 'Name', type: 'title', deletedAt: null },
  {
    id: 'p2',
    name: 'Tags',
    type: 'multi_select',
    config: { options: [{ id: 'o1', label: 'Red' }] },
    deletedAt: null,
  },
  { id: 'p3', name: 'Old', type: 'text', deletedAt: 5 },
]

describe('availableProperties', () => {
  it('hides used and deleted properties', () => {
    const out = availableProperties(props, [{ propertyId: 'p1' }])
    expect(out.map((p) => p.id)).toEqual(['p2'])
  })
})

describe('moveId', () => {
  it('moves a step and ignores out of range or unknown ids', () => {
    expect(moveId(['a', 'b', 'c'], 'b', -1)).toEqual(['b', 'a', 'c'])
    expect(moveId(['a', 'b', 'c'], 'a', -1)).toEqual(['a', 'b', 'c'])
    expect(moveId(['a', 'b', 'c'], 'z', 1)).toEqual(['a', 'b', 'c'])
  })
})

describe('rules inputs', () => {
  it('round trips and keeps other keys', () => {
    const r = rulesFromInputs(
      'text',
      { ...EMPTY_RULE_INPUTS, maxChars: '20' },
      { visibleWhen: { x: 1 }, min: 3 },
    )
    expect(r).toEqual({ rules: { visibleWhen: { x: 1 }, maxChars: 20 } })
    expect(inputsFromRules({ maxChars: 20 }).maxChars).toBe('20')
  })
  it('rejects bad numbers and inverted ranges', () => {
    expect('error' in rulesFromInputs('number', { ...EMPTY_RULE_INPUTS, min: 'x' }, {})).toBe(true)
    expect(
      'error' in rulesFromInputs('number', { ...EMPTY_RULE_INPUTS, min: '5', max: '2' }, {}),
    ).toBe(true)
    expect('error' in rulesFromInputs('text', { ...EMPTY_RULE_INPUTS, maxChars: '0' }, {})).toBe(
      true,
    )
  })
})

describe('inbox display', () => {
  it('maps choice ids to labels and booleans to words', () => {
    expect(
      displayValue({ propertyType: 'multi_select', propertyId: 'p2' }, ['o1', 'zz'], props),
    ).toBe('Red, zz')
    expect(displayValue({ propertyType: 'checkbox', propertyId: 'p9' }, true, props)).toBe('Yes')
    expect(displayValue({ propertyType: 'text', propertyId: 'p1' }, '', props)).toBe('')
  })
  it('notes a broken property', () => {
    expect(healthNote({ propertyId: 'p9', propertyType: 'text' }, props)).toMatch(/gone/)
    expect(healthNote({ propertyId: 'p1', propertyType: 'title' }, props)).toBeNull()
  })
})

describe('Arabic strings and upload progress', () => {
  it('picks Arabic only for ar codes and uses Arabic digits', () => {
    expect(formStrings('ar-EG')).not.toBe(formStrings('en'))
    expect(formStrings(undefined)).toBe(formStrings('en'))
    expect(formStrings('ar').bytes(2048)).toMatch(/[\u0660-\u0669]/)
  })
  it('progress only moves forward and is clamped', () => {
    const item: UploadItem = {
      key: 'k',
      name: 'a',
      size: 1,
      status: 'uploading',
      progress: 0.5,
    } as UploadItem
    const a = uploadReducer([item], { type: 'progress', key: 'k', fraction: 0.2 })
    expect(a[0].progress).toBe(0.5)
    const b = uploadReducer(a, { type: 'progress', key: 'k', fraction: 7 })
    expect(b[0].progress).toBe(1)
  })
})
