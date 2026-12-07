/**
 * The owner's form settings panel mounts at all, and its copy comes from the Arabic catalog.
 *
 * On main this file fails before it can assert anything: `FormSettingsPanel` called a bare `t(...)`
 * at thirteen sites and bound only `tr` (`const tr = useAppTranslator(locale)` at :53), so mounting
 * it threw `ReferenceError: t is not defined` - in English as well as Arabic. Nothing mounted it
 * before this file, which is why a dead settings panel sat in the tree unnoticed.
 *
 * The expectations are rendered from the catalog with the same translator the panel uses, so the
 * assertion follows the copy instead of hard-coding it.
 */
import React from 'react'
import { afterEach, describe, expect, it, vi } from 'vitest'
import { cleanup, render, screen } from '@testing-library/react'
import { createTranslator } from '@learning-hub/core/i18n/index'

const ar = createTranslator('ar')

vi.mock('@/lib/use-app-translator', () => ({
  useAppTranslator: () => ({ locale: 'ar', dir: 'rtl', t: ar.t }),
}))

vi.mock('@/lib/transport', () => ({
  apiGet: vi.fn(async () => ({})),
  apiSend: vi.fn(async () => ({})),
}))

import { FormSettingsPanel } from '../../src/components/forms/FormSettingsPanel'

const strip = (text: string) => text.replace(/[\u2066-\u2069\u200e\u200f]/g, '')

afterEach(() => cleanup())

describe('the form settings panel', () => {
  it('mounts, and states its sections in Arabic', async () => {
    render(
      <FormSettingsPanel
        formId="f1"
        settings={{}}
        timeLimitMinutes={null}
        saved={() => {}}
        locale="ar"
      />,
    )

    const notifications = await screen.findByText(strip(ar.t('s4.el.forms.settings.notifications')))
    expect(strip(notifications.textContent ?? '')).toContain(
      strip(ar.t('s4.el.forms.settings.notifications')),
    )
    expect(
      screen.getByText(strip(ar.t('l7.forms.oneResponse.label')), { selector: 'legend' }),
    ).toBeTruthy()
    expect(
      screen.getByRole('button', { name: strip(ar.t('s4.el.forms.settings.save')) }),
    ).toBeTruthy()
  })
})
