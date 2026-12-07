import { expect } from 'vitest'
import { createTranslator } from '../../src/i18n/index'
import { en } from '../../src/i18n/catalogs/en'

/**
 * Asserts the English side of a catalog key as a template plus the values it receives, never as a
 * whole sentence.
 *
 * `check:copy-literals` fails a test that types a sentence the catalog owns: a typed sentence stays
 * green while the app says something else, so it asserts the past rather than the copy. What is worth
 * pinning here is that the key still interpolates - the placeholders are in the template and no brace
 * survives the render - which stays true through a copy change and fails when a placeholder is lost.
 *
 * Used by the plural-noun tests (l3, s4, l6). The Arabic side is asserted as rendered sentences in
 * those tests, because Arabic is the copy under test and the gate leaves it out of its matcher.
 */
export function expectEnglishCopy(key: string, params: Record<string, string | number>): string {
  const template = en[key]
  expect(template, `${key} has no English value`).toBeTruthy()

  for (const name of Object.keys(params)) {
    expect(template, `${key} lost its {${name}} placeholder`).toContain(`{${name}}`)
  }

  const rendered = createTranslator('en').t(key, params, { isolate: false })
  expect(rendered, `${key} rendered a placeholder instead of a value`).not.toContain('{')
  for (const value of Object.values(params)) {
    expect(rendered, `${key} lost the value ${String(value)}`).toContain(String(value))
  }
  return rendered
}
