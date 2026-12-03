import { describe, expect, it } from 'vitest'
import {
  branchValueNodes,
  concreteBranchTypes,
  displayConfigFor,
  isFormatAllowed,
  mixedTypeWarning,
  resultDisplayOf,
} from '../src/databases/formula/result-display'
import { parseFormula, type FormulaNode } from '../src/databases/formula/index'

function ast(text: string): FormulaNode {
  const result = parseFormula(text)
  if (!result.ok) throw new Error(`fixture does not parse: ${text}`)
  return result.formula.ast
}

const props = new Map<string, 'number' | 'text' | 'boolean' | 'date'>([
  ['amount', 'number'],
  ['name', 'text'],
  ['done', 'boolean'],
])

describe('DBS-063.1 type to display config', () => {
  it('maps each result type to a display kind', () => {
    expect(displayConfigFor('number').kind).toBe('number')
    expect(displayConfigFor('text').kind).toBe('text')
    expect(displayConfigFor('boolean').kind).toBe('checkbox')
    expect(displayConfigFor('date').kind).toBe('date')
    expect(displayConfigFor('list').kind).toBe('list')
    expect(displayConfigFor('empty').kind).toBe('empty')
    expect(displayConfigFor('any').kind).toBe('text')
  })

  it('offers plain, percent and currency only for number results', () => {
    expect(displayConfigFor('number').formats).toEqual(['plain', 'percent', 'currency'])
    expect(displayConfigFor('number').defaultFormat).toBe('plain')
    expect(isFormatAllowed('number', 'currency')).toBe(true)
    expect(isFormatAllowed('number', 'percent')).toBe(true)
  })

  it('refuses a number format on a text, boolean or date result', () => {
    expect(isFormatAllowed('text', 'currency')).toBe(false)
    expect(isFormatAllowed('boolean', 'percent')).toBe(false)
    expect(isFormatAllowed('date', 'currency')).toBe(false)
    expect(displayConfigFor('text').defaultFormat).toBeNull()
  })

  it('refuses an unknown format name even on a number result', () => {
    expect(isFormatAllowed('number', 'euro')).toBe(false)
  })

  it('shows a formula of a number as a number cell', () => {
    const display = resultDisplayOf(ast('prop("Amount") * 2'), props)
    expect(display.type).toBe('number')
    expect(display.config.kind).toBe('number')
    expect(display.warning).toBeNull()
  })

  it('shows a comparison as a checkbox', () => {
    const display = resultDisplayOf(ast('prop("Amount") > 3'), props)
    expect(display.type).toBe('boolean')
    expect(display.config.kind).toBe('checkbox')
  })

  it('shows a text concatenation as text', () => {
    const display = resultDisplayOf(ast('prop("Name") + "!"'), props)
    expect(display.type).toBe('text')
    expect(display.config.formats).toEqual([])
  })

  it('shows a date function result as a date', () => {
    const display = resultDisplayOf(ast('today()'), props)
    expect(display.type).toBe('date')
    expect(display.config.kind).toBe('date')
  })

  it('keeps the value numeric: a number format is a display setting only', () => {
    // The display config never alters the expression; the result type stays number,
    // so sorting and sums still treat the value as a number.
    const display = resultDisplayOf(ast('prop("Amount") + 1'), props)
    expect(display.type).toBe('number')
    expect(display.config.formats).toContain('currency')
  })

  it('falls back to text when a property type is unknown', () => {
    const display = resultDisplayOf(ast('prop("Missing")'), props)
    expect(display.type).toBe('any')
    expect(display.config.kind).toBe('text')
  })
})

describe('DBS-063.2 mixed-type results', () => {
  it('finds both branches of if', () => {
    const node = ast('if(prop("Done"), 1, "none")')
    expect(branchValueNodes(node)).toHaveLength(2)
  })

  it('warns when the two branches of if return different types', () => {
    const warning = mixedTypeWarning(ast('if(prop("Done"), 1, "none")'), props)
    expect(warning).toEqual({ code: 'mixed_result_types', types: ['number', 'text'] })
  })

  it('does not warn when both branches return the same type', () => {
    expect(mixedTypeWarning(ast('if(prop("Done"), 1, prop("Amount"))'), props)).toBeNull()
  })

  it('does not count an empty branch as a second type', () => {
    expect(mixedTypeWarning(ast('if(prop("Done"), 1, null)'), props)).toBeNull()
  })

  it('does not count an unknown branch as a second type', () => {
    expect(mixedTypeWarning(ast('if(prop("Done"), 1, prop("Missing"))'), props)).toBeNull()
  })

  it('checks every value branch of ifs, not only the first', () => {
    const node = ast('ifs(prop("Done"), 1, prop("Amount") > 2, "two", "other")')
    expect(concreteBranchTypes(node, props)).toEqual(['number', 'text'])
    expect(mixedTypeWarning(node, props)?.types).toEqual(['number', 'text'])
  })

  it('treats an odd trailing argument of ifs as the else value', () => {
    const node = ast('ifs(prop("Done"), 1, prop("Amount") > 2, 2, 3)')
    expect(branchValueNodes(node)).toHaveLength(3)
    expect(mixedTypeWarning(node, props)).toBeNull()
  })

  it('walks nested conditionals to find a mixed branch deep inside', () => {
    const node = ast('if(prop("Done"), if(prop("Amount") > 1, 1, 2), "late")')
    expect(mixedTypeWarning(node, props)?.types).toEqual(['number', 'text'])
  })

  it('shows mixed results as text, with the warning attached', () => {
    const display = resultDisplayOf(ast('if(prop("Done"), 1, "none")'), props)
    expect(display.type).toBe('text')
    expect(display.warning?.code).toBe('mixed_result_types')
  })

  it('keeps the single type of a branch that has one concrete type', () => {
    const display = resultDisplayOf(ast('if(prop("Done"), 1, null)'), props)
    expect(display.type).toBe('number')
    expect(display.warning).toBeNull()
  })

  it('does not warn for a formula that is not a conditional', () => {
    expect(mixedTypeWarning(ast('1 + 2'), props)).toBeNull()
  })
})
