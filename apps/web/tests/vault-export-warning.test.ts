/**
 * ENC-036: the vault export is a plain Markdown archive. The export action has to say so, in
 * the UI and before it writes. These assertions hold the sentence in place in both locales and
 * hold its position above the download button, so the warning cannot drift below the action it
 * is about.
 */
import { describe, expect, it, vi } from 'vitest'
import { renderToString } from 'react-dom/server'
import React from 'react'
import { VaultExportOptions } from '../src/components/pages/VaultExportOptions'
import { en } from '../../../packages/core/src/i18n/catalogs/lanes/l5-security-vault'
import { ar } from '../../../packages/core/src/i18n/catalogs/lanes/l5-security-vault.ar'

const locale = vi.hoisted(() => ({ current: 'en' }))
vi.mock('../src/lib/settings-store', () => ({ useStoredSetting: () => locale.current }))

const run = async (fn: () => Promise<void>) => {
  await fn()
}

function render(loc: 'en' | 'ar'): string {
  locale.current = loc
  return renderToString(
    React.createElement(VaultExportOptions, { workspaceId: 'ws-1', pages: [], busy: false, run }),
  )
}

describe('vault export says the archive is not encrypted (ENC-036)', () => {
  it('shows the warning above the download button in English', () => {
    const html = render('en')
    const warning = en['vault.export.plaintextWarning']
    expect(html).toContain(warning)
    expect(html).toContain('not encrypted')
    // The titles and the attachment names are readable in the archive, so the sentence says so.
    expect(warning).toMatch(/anyone who opens the file/)
    expect(warning).toMatch(/attachment file name/)
    expect(html.indexOf('data-testid="vault-export-warning"')).toBeLessThan(
      html.indexOf('Download pages (.zip)'),
    )
    expect(html).toContain('role="note"')
  })

  it('shows the same warning in Arabic, before the button', () => {
    const html = render('ar')
    expect(html).toContain(ar['vault.export.plaintextWarning'])
    expect(html).toContain('غير مشفّر')
    expect(html).toContain('كل عنوان صفحة وكل اسم ملف مرفق')
    expect(html.indexOf('data-testid="vault-export-warning"')).toBeLessThan(
      html.indexOf('تنزيل الصفحات (.zip)'),
    )
  })

  it('keeps the warning in both locales, translated and never identical', () => {
    expect(en['vault.export.plaintextWarning'].trim()).not.toBe('')
    expect(ar['vault.export.plaintextWarning'].trim()).not.toBe('')
    expect(ar['vault.export.plaintextWarning']).not.toBe(en['vault.export.plaintextWarning'])
    expect(Object.keys(ar).sort()).toEqual(Object.keys(en).sort())
  })

  it('still renders the download action itself', () => {
    expect(render('en')).toContain('Download pages (.zip)')
  })
})
