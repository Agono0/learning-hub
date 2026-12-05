/** The compare panel says the change list is on the clipboard only after the write succeeded. */
import { readFileSync } from 'node:fs'
import { join } from 'node:path'
import { describe, expect, it } from 'vitest'
import { en } from '@learning-hub/core/i18n/catalogs/lanes/l6m-multidoc'
import { ar } from '@learning-hub/core/i18n/catalogs/lanes/l6m-multidoc.ar'

const panel = readFileSync(
  join(__dirname, '../src/components/reading/multidoc/ComparePanel.tsx'),
  'utf8',
)

describe('compare copy outcome', () => {
  it('does not fire the clipboard write and forget it', () => {
    expect(panel).not.toMatch(/void navigator\.clipboard/)
  })

  it('sets copied only inside the success handler', () => {
    const calls = panel.match(/setCopied\(true\)/g) ?? []
    expect(calls).toHaveLength(1)
    const success = panel.slice(panel.indexOf('write.then('), panel.indexOf('setCopyFailed(true)'))
    expect(success).toContain('setCopied(true)')
  })

  it('shows a failure line as an alert', () => {
    expect(panel).toContain("t('l6m.compare.copyFailed')")
    expect(panel).toContain('role="alert"')
  })

  it('has the failure line in English and Arabic', () => {
    expect(en['l6m.compare.copyFailed']).toBeTruthy()
    expect(ar['l6m.compare.copyFailed']).toMatch(/[\u0600-\u06FF]/)
  })
})
