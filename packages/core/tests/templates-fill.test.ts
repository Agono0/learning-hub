/** Template placeholder filling under the designer rules (DSG-401). */
import { describe, expect, it } from 'vitest'
import {
  MAX_PROMPT_VALUE_CHARS,
  codeRanges,
  escapeAsText,
  fillTemplate,
  normalizePromptValue,
} from '../src/templates/fill'

describe('filling', () => {
  it('fills known placeholders and leaves unknown ones literal and flagged', () => {
    const result = fillTemplate('Week {{week}} of {{course}}', { week: '12' })
    expect(result.body).toBe('Week 12 of {{course}}')
    expect(result.unknown).toEqual(['course'])
    expect(result.filled).toEqual(['week'])
  })

  it('never fills inside code', () => {
    const body = 'Inline `{{week}}` and\n\n```\n{{week}}\n```\n\nOutside {{week}}'
    expect(codeRanges(body)).toHaveLength(2)
    const result = fillTemplate(body, { week: '9' })
    expect(result.body).toContain('`{{week}}`')
    expect(result.body).toContain('{{week}}\n```')
    expect(result.body.endsWith('Outside 9')).toBe(true)
  })

  it('is a single pass, so a value containing braces is not re-expanded', () => {
    const result = fillTemplate('{{a}} {{b}}', { a: '{{b}}', b: 'B' })
    expect(result.body).toBe('{{b}} B')
  })

  it('trims and caps prompted values and escapes them as text', () => {
    expect(normalizePromptValue('  hi  ')).toBe('hi')
    expect(normalizePromptValue('x'.repeat(MAX_PROMPT_VALUE_CHARS + 50))).toHaveLength(
      MAX_PROMPT_VALUE_CHARS,
    )
    expect(escapeAsText('<b>&"\'')).toBe('&lt;b&gt;&amp;&quot;&#39;')
    expect(fillTemplate('{{a}}', { a: '<b>bold</b>' }).body).toBe('&lt;b&gt;bold&lt;/b&gt;')
  })

  it('can fill raw when the caller renders markdown itself', () => {
    expect(fillTemplate('{{a}}', { a: '<b>x</b>' }, { escape: false }).body).toBe('<b>x</b>')
  })

  it('reports every unknown placeholder once, in first-seen order', () => {
    const result = fillTemplate('{{z}} {{y}} {{z}}', {})
    expect(result.unknown).toEqual(['z', 'y'])
    expect(result.body).toBe('{{z}} {{y}} {{z}}')
  })
})
