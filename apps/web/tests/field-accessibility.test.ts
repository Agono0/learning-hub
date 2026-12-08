import { describe, expect, it } from 'vitest'
import React from 'react'
import { renderToStaticMarkup } from 'react-dom/server'
import { TextField, TextArea, SelectField } from '../src/ui/Field'
import { isTemporalType } from '../src/components/ui/temporal-input'
const h = React.createElement
describe('field identity and composed accessible descriptions', () => {
  const controls: React.ComponentType<{
    id?: string
    label: string
    hint?: string
    error?: string
    required?: boolean
    requiredLabel?: string
    'aria-describedby'?: string
  }>[] = [TextField, TextArea, SelectField]
  for (const Control of controls) {
    it(`control associates caller id, hint, error and external description`, () => {
      const html = renderToStaticMarkup(
        h(Control, {
          id: 'name',
          label: 'Name',
          hint: 'Hint',
          error: 'Fix it',
          required: true,
          'aria-describedby': 'outside name-hint',
          requiredLabel: 'مطلوب',
        }),
      )
      expect(html).toContain('for="name"')
      expect(html).toContain('id="name"')
      expect(html).toContain('aria-describedby="outside name-hint name-error"')
      expect(html).toContain('id="name-hint"')
      expect(html).toContain('id="name-error"')
      expect(html).toContain('aria-invalid="true"')
      expect(html).toContain('aria-required="true"')
      expect(html).toContain('مطلوب')
    })
  }
  it('lets explicit direction and caller invalid state survive with safe text', () => {
    const html = renderToStaticMarkup(
      h(TextField, { label: '<unsafe>', dir: 'ltr', 'aria-invalid': 'grammar' }),
    )
    expect(html).toContain('dir="ltr"')
    expect(html).toContain('aria-invalid="grammar"')
    expect(html).toContain('&lt;unsafe&gt;')
    expect(renderToStaticMarkup(h(TextArea, { label: 'Arabic' }))).toContain('dir="auto"')
  })
  it('generates distinct identities without a caller id and no spurious invalid flag', () => {
    const html = renderToStaticMarkup(
      h('div', null, h(TextField, { label: 'One' }), h(TextField, { label: 'Two' })),
    )
    const ids = [...html.matchAll(/<input[^>]*id="([^"]+)"/g)].map((match) => match[1])
    expect(ids).toHaveLength(2)
    expect(new Set(ids).size).toBe(2)
    expect(html).not.toContain('aria-invalid')
  })
})

describe('the temporal input type guard', () => {
  it('accepts the five types a native control draws a format pattern for', () => {
    for (const type of ['date', 'time', 'datetime-local', 'month', 'week']) {
      expect(isTemporalType(type)).toBe(true)
    }
  })

  it('rejects a type that is not one of them, and an absent one', () => {
    expect(isTemporalType('text')).toBe(false)
    expect(isTemporalType('datetime')).toBe(false)
    expect(isTemporalType(undefined)).toBe(false)
  })
})
