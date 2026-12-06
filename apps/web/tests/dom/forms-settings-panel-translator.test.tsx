/**
 * The panel calls the translator it already holds.
 *
 * 54a13ef1cff0 renamed this file's call sites to `tr.t(` while the local was already `tr`, so
 * eighteen call sites read `tr.tr.t(...)`. `Translator` is `{ locale, dir, t, has }` - there is no
 * second `tr` - so the first one threw and the /forms settings panel could not render at all.
 * Nothing caught it: no test rendered this component, and the partition typecheck on the box is
 * killed before it checks a file. This renders it and reads the words a reader gets.
 */
import React from 'react'
import { afterEach, describe, expect, it, vi } from 'vitest'
import { cleanup, render } from '@testing-library/react'

const state = vi.hoisted(() => ({ locale: 'en' }))

vi.mock('@/lib/settings-store', () => ({
  useStoredSetting: (id: string) => (id === 'language.locale' ? state.locale : 'latn'),
  writeStoredSetting: () => undefined,
  SETTINGS_CHANGED_EVENT: 'settings-changed',
  subscribe: () => () => undefined,
}))

import { FormSettingsPanel } from '../../src/components/forms/FormSettingsPanel'

afterEach(cleanup)

describe('FormSettingsPanel', () => {
  it('renders the owner settings instead of throwing on the translator', () => {
    const { container } = render(
      <FormSettingsPanel formId="frm-1" settings={{}} timeLimitMinutes={null} saved={() => undefined} />,
    )
    const text = container.textContent ?? ''
    expect(text.length).toBeGreaterThan(0)
    // A raw key on screen means the copy did not resolve; a throw means it never got this far.
    expect(text).not.toMatch(/\bl7\.forms\./)
  })
})
