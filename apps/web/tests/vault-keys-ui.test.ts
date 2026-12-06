/**
 * Recovery key dialog and at-rest panel (spec 27, ENC-055, ENC-060): the one-time key renders left to
 * right inside a mirrored layout, the checkbox gates "Done", the two limit sentences are present in both
 * languages, the Arabic confirmation word is accepted only in Arabic, and the form checks run before
 * any key work. Rendered to static markup, so no browser is needed.
 */
import React from 'react'
import { renderToStaticMarkup } from 'react-dom/server'
import { describe, expect, it } from 'vitest'
import { IDLE_JOB } from '@learning-hub/core/private-vault/at-rest'
import { MIN_PASSPHRASE_LENGTH } from '@learning-hub/core/private-vault/key-ring'
import { createTranslator } from '@learning-hub/core/i18n'
import { RecoveryKeyDialog, RecoveryKeyWarning } from '@/components/RecoveryKeyDialog'
import {
  AT_REST_DISABLE_WORD_AR,
  VaultAtRestPanel,
  canDisableAtRest,
  checkEnableForm,
} from '@/components/VaultAtRestPanel'
const en = createTranslator('en').t

const KEY = 'ABCDEFGH-JKMNPQRS-TVWXYZ01-23456789-ABCDEFGH'

const dialog = (locale: string, open = true) =>
  renderToStaticMarkup(
    React.createElement(RecoveryKeyDialog, { open, recoveryKey: KEY, locale, onClose: () => {} }),
  )

const panel = (props: Partial<React.ComponentProps<typeof VaultAtRestPanel>> = {}) =>
  renderToStaticMarkup(
    React.createElement(VaultAtRestPanel, {
      mode: 'off',
      job: IDLE_JOB,
      onEnable: () => {},
      onDisable: () => {},
      ...props,
    }),
  )

describe('recovery key dialog', () => {
  it('shows the key once, left to right, with copy, print and the checkbox', () => {
    const html = dialog('en')
    expect(html).toContain(KEY)
    expect(html).toMatch(/<code[^>]*dir="ltr"[^>]*>/)
    expect(html).toContain('Copy')
    expect(html).toContain('Print card')
    expect(html).toContain('I saved this key')
  })

  it('keeps Done disabled until the checkbox is ticked and offers closing without it', () => {
    const html = dialog('en')
    expect(html).toContain('Close without confirming')
    expect(html).toMatch(/<button[^>]*disabled[^>]*>Done<\/button>|disabled=""[^>]*>[^<]*Done/)
  })

  it('renders nothing when closed, so the key is not in the page', () => {
    expect(dialog('en', false)).not.toContain(KEY)
  })

  it('is mirrored and translated in Arabic while the key stays left to right', () => {
    const html = dialog('ar')
    expect(html).toContain('مفتاح الاسترداد')
    expect(html).toContain('dir="rtl"')
    expect(html).toMatch(/<code[^>]*dir="ltr"[^>]*>/)
  })

  it('has a warning for a key that was never confirmed', () => {
    expect(renderToStaticMarkup(React.createElement(RecoveryKeyWarning, {}))).toContain(
      'Recovery key not confirmed',
    )
  })
})

describe('at-rest panel', () => {
  it('shows both limit sentences in English and Arabic', () => {
    for (const locale of ['en', 'ar']) {
      const { t } = createTranslator(locale)
      const html = panel({ locale })
      expect(html).toContain(t('vaultkeys.atrest.limit1'))
      expect(html).toContain(t('vaultkeys.atrest.limit2'))
    }
  })

  it('mirrors in Arabic and keeps passphrase fields left to right', () => {
    const html = panel({ locale: 'ar' })
    expect(html).toContain('dir="rtl"')
    expect(html.match(/type="password"[^>]*dir="ltr"|dir="ltr"[^>]*type="password"/g)).toHaveLength(
      2,
    )
  })

  it('when off shows the enable form, and when on shows no form until turned off', () => {
    expect(panel()).toContain('Turn on')
    const on = panel({ mode: 'on' })
    expect(on).not.toContain('Turn on')
    expect(on).toContain('On')
  })

  it('shows progress while converting and a resume note after a failure', () => {
    const running = panel({
      mode: 'off',
      job: { kind: 'enable', state: 'running', cursor: 3, total: 10 },
    })
    expect(running).toContain('Re-encrypting: 3 of 10')
    expect(running).toContain('Converting')
    const failed = panel({ job: { kind: 'enable', state: 'failed', cursor: 3, total: 10 } })
    expect(failed).toContain(en('vaultkeys.atrest.failed'))
  })
})

describe('form checks', () => {
  it('refuses a short or mismatched passphrase before any key work', () => {
    expect(checkEnableForm('x'.repeat(MIN_PASSPHRASE_LENGTH - 1), 'x')).toBe('short')
    const pass = 'x'.repeat(MIN_PASSPHRASE_LENGTH)
    expect(checkEnableForm(pass, pass + '!')).toBe('mismatch')
    expect(checkEnableForm(pass, pass)).toBeNull()
  })

  it('accepts the English word always and the Arabic word only in Arabic', () => {
    expect(canDisableAtRest(' Unencrypted ')).toBe(true)
    expect(canDisableAtRest('yes')).toBe(false)
    expect(canDisableAtRest(AT_REST_DISABLE_WORD_AR, 'ar')).toBe(true)
    expect(canDisableAtRest(AT_REST_DISABLE_WORD_AR, 'en')).toBe(false)
  })
})
