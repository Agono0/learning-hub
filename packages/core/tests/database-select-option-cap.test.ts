/** The select-option cap on both sides: a multi-select cell and a select property's config. */
import { describe, expect, it } from 'vitest'
import {
  DATABASE_LIMITS,
  DatabaseError,
  validateCell,
  validatePropertyConfig,
  type DatabaseProperty,
} from '../src/databases/index'

const id = (n: number) => `0000000000000000000000${String(n).padStart(4, '0')}`
const optionIds = (count: number, offset = 0) =>
  Array.from({ length: count }, (_, n) => `opt-${offset + n}`)

const options = (count: number) =>
  optionIds(count).map((optionId, n) => ({ id: optionId, label: `L${n}`, color: 'blue' }))

const multiSelect = (optionCount: number): DatabaseProperty => ({
  id: id(1),
  name: 'Tags',
  type: 'multi_select',
  config: { options: options(optionCount) },
  position: id(2),
  deletedAt: null,
})

const messageOf = (run: () => void): string | null => {
  try {
    run()
  } catch (error) {
    return error instanceof DatabaseError ? error.message : `not a DatabaseError: ${String(error)}`
  }
  return null
}

describe('select option cap', () => {
  it('accepts exactly the cap in one multi-select cell and refuses one more', () => {
    const property = multiSelect(DATABASE_LIMITS.options)
    expect(() => validateCell(property, optionIds(DATABASE_LIMITS.options))).not.toThrow()
    expect(messageOf(() => validateCell(property, optionIds(DATABASE_LIMITS.options + 1)))).toBe(
      'Multi-select needs unique option ids',
    )
  })

  it('applies the cell cap before it looks the ids up, so unknown ids still hit the cap', () => {
    const property = multiSelect(1)
    expect(
      messageOf(() => validateCell(property, optionIds(DATABASE_LIMITS.options + 1, 5000))),
    ).toBe('Multi-select needs unique option ids')
    expect(messageOf(() => validateCell(property, ['not-an-option']))).toBe(
      'Select value must reference a defined option',
    )
  })

  it('accepts exactly the cap in a select config and refuses one more option', () => {
    expect(() =>
      validatePropertyConfig('select', { options: options(DATABASE_LIMITS.options) }),
    ).not.toThrow()
    expect(
      messageOf(() =>
        validatePropertyConfig('select', { options: options(DATABASE_LIMITS.options + 1) }),
      ),
    ).toBe('Select config needs at most 1000 options')
  })
})
