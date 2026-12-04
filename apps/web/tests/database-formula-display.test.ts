/**
 * A formula column's display (DBS-063): the type the module decides, the formats it offers, the
 * mixed-type warning, and the author's stored format applied to a number cell.
 */
import { expect, it } from 'vitest'
import { formulaCellDisplay, formulaColumnDisplay } from '@/lib/database-formula-display'

const ok = (value: unknown) => ({ ok: true, value }) as never

it('reads the result type and the formats a number formula offers', () => {
  const display = formulaColumnDisplay('1 + 2')
  expect(display?.type).toBe('number')
  expect(display?.formats).toEqual(['plain', 'percent', 'currency'])
  expect(display?.mixed).toBe(false)
})

it('offers no format for a text formula', () => {
  const display = formulaColumnDisplay('"a"')
  expect(display?.type).toBe('text')
  expect(display?.formats).toEqual([])
})

it('warns when the branches return more than one concrete type', () => {
  const display = formulaColumnDisplay('if(true, 1, "text")')
  expect(display?.mixed).toBe(true)
  expect(display?.type).toBe('text')
})

it('says nothing for a formula that does not parse', () => {
  expect(formulaColumnDisplay('1 +')).toBeNull()
  expect(formulaColumnDisplay('')).toBeNull()
  expect(formulaColumnDisplay(undefined)).toBeNull()
})

it('applies the stored format to a number and leaves the rest alone', () => {
  expect(formulaCellDisplay(ok(0.256), 'percent')).toBe('25.6%')
  expect(formulaCellDisplay(ok(12), 'currency', 'EUR')).toContain('12')
  expect(formulaCellDisplay(ok(12), 'plain')).toBe('12')
  expect(formulaCellDisplay(ok('text'), 'percent')).toBe('text')
  expect(formulaCellDisplay({ ok: false, error: { label: 'boom' } } as never, 'percent')).toBe(
    'boom',
  )
  expect(formulaCellDisplay(undefined, 'percent')).toBe('')
})
