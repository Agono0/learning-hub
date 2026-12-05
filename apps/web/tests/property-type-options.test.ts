/**
 * The add-property type picker shows translated labels in both locales and never a raw type name.
 */
import React from 'react'
import { renderToStaticMarkup } from 'react-dom/server'
import { createTranslator } from '@learning-hub/core/i18n/index'
import { PROPERTY_TYPES } from '@learning-hub/core/databases/index'
import { describe, expect, it } from 'vitest'
import { PropertyTypeOptions } from '../src/components/databases/PropertyTypeOptions'

const addable = PROPERTY_TYPES.filter((t) => t !== 'title')
const render = (locale: string) =>
  renderToStaticMarkup(
    React.createElement(
      'select',
      null,
      React.createElement(PropertyTypeOptions, { t: createTranslator(locale).t }),
    ),
  )
const labels = (html: string) => [...html.matchAll(/<option value="([^"]+)">([^<]*)<\/option>/g)]

describe.each(['en', 'ar'])('property type picker (%s)', (locale) => {
  it('offers every addable type with a label that is not the raw type name', () => {
    const rows = labels(render(locale))
    expect(rows.map((r) => r[1])).toEqual(addable)
    for (const [, type, label] of rows) {
      expect(label).not.toBe(type)
      expect(label).not.toContain('database.workspace')
      expect(label.trim()).not.toBe('')
    }
  })
})

it('url and email read as Link-style labels in Arabic and English', () => {
  const ar = new Map(labels(render('ar')).map((r) => [r[1], r[2]]))
  const en = new Map(labels(render('en')).map((r) => [r[1], r[2]]))
  expect(en.get('url')).toBe('URL')
  expect(en.get('email')).toBe('Email')
  expect(ar.get('url')).toBe('رابط')
  expect(ar.get('email')).toBe('بريد إلكتروني')
})
