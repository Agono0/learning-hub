/**
 * Template variables (spec 04 PGS-123): an undeclared name becomes a text prompt, a required value
 * blocks creation, an unfilled one renders as its bracketed name, and a formula-like token stays text.
 */
import { describe, expect, it } from 'vitest'
import {
  renderTemplate,
  templateFormVariables,
  templateReady,
  templateVariableNames,
  todayForTemplate,
} from '../src/templates/variables'

describe('names and form', () => {
  it('lists each name once in the order it appears', () => {
    expect(templateVariableNames('{{course}} then {{date}} then {{course}}')).toEqual([
      'course',
      'date',
    ])
  })

  it('turns an undeclared name into a text variable prompted by its name', () => {
    const form = templateFormVariables('Hello {{name}}', [])
    expect(form).toEqual([{ name: 'name', type: 'text', prompt: 'name', required: false }])
  })

  it('keeps declared order and drops a declared variable the body never uses', () => {
    const form = templateFormVariables('{{b}} {{a}}', [
      { name: 'a', type: 'date', required: true },
      { name: 'b', type: 'text' },
      { name: 'unused', type: 'text' },
    ])
    expect(form.map((v) => v.name)).toEqual(['a', 'b'])
    expect(form[0].type).toBe('date')
  })
})

describe('rendering', () => {
  it('fills a value, then a default, then the bracketed name', () => {
    const variables = [
      { name: 'a', type: 'text' as const, default: 'A default' },
      { name: 'b', type: 'text' as const },
    ]
    expect(renderTemplate('{{a}}|{{b}}', variables, { a: 'given' }).body).toBe('given|[b]')
    expect(renderTemplate('{{a}}', variables).body).toBe('A default')
  })

  it('reports a required variable with no value and blocks the create', () => {
    const render = renderTemplate(
      '{{title}}',
      [{ name: 'title', type: 'text', required: true }],
      {},
    )
    expect(render.problems).toEqual([{ name: 'title', problem: 'required' }])
    expect(templateReady(render)).toBe(false)
    expect(render.body).toBe('[title]')
  })

  it('treats a formula-like token as text', () => {
    const render = renderTemplate('{{1+1}}', [], {})
    expect(render.body).toBe('{{1+1}}')
  })
})

describe('dates', () => {
  it('gives today in the workspace calendar', () => {
    expect(todayForTemplate(Date.UTC(2026, 10, 30, 12), 'UTC')).toBe('2026-11-30')
  })
})
