/**
 * The device-readiness line is Arabic punctuation and the reader's digits (#5913 follow-up).
 *
 * Two things the first Arabic frame showed and neither is the catalog's words:
 *
 * - the pending permissions were joined with a Latin comma ("الإشعارات, إشعارات الويب"), because
 *   the component joined with `', '` instead of the catalog's list separator. `message.ts` names
 *   that separator as the one a list joins with (`LIST_SEPARATOR_KEY`), so the punctuation belongs
 *   to the reader, not to a `dir` guess at the call site;
 * - the counts printed Latin digits. That one is not a defect: the translator writes a numeric
 *   argument through the numeral preference, and `'auto'` - the default for a reader who never
 *   chose - leaves them Latin on purpose. This test pins both halves, so the day the preference is
 *   ignored the second half fails, and the day the comma comes back the first half does.
 */
import React from 'react'
import { describe, expect, it, vi } from 'vitest'
import { render } from '@testing-library/react'
import { createTranslator } from '@learning-hub/core/i18n'
import { ar } from '@learning-hub/core/i18n/catalogs/ar'

const h = vi.hoisted(() => ({
  numerals: 'arab',
  snapshot: {} as Record<string, unknown>,
}))

vi.mock('@/lib/use-permissions', () => ({
  usePermissionSnapshot: () => h.snapshot,
  usePermissionPrefs: () => ({
    prefs: { decisions: {}, lastAskedAt: {} },
    decide: vi.fn(),
    claim: vi.fn(),
    reset: vi.fn(),
  }),
  useRequestPermission: () => vi.fn(),
}))

vi.mock('@/platform/permissions', () => ({
  currentPlatform: () => 'web',
  sendTestNotification: vi.fn(),
}))

/** The real Arabic catalog and a real translator: the point is what the app actually renders. */
vi.mock('@/lib/use-app-translator', () => ({
  useAppTranslator: () => createTranslator('ar', { ar }, { numerals: h.numerals }),
}))

import { PermissionCenter } from '@/components/PermissionCenter'

describe('PermissionCenter readiness line in Arabic', () => {
  it('joins the pending list with the Arabic comma and writes the counts in the chosen digits', () => {
    h.numerals = 'arab'
    h.snapshot = {
      data: { notifications: 'denied', push: 'denied' },
      isError: false,
      isLoading: false,
    }
    render(<PermissionCenter />)
    const text = document.body.textContent ?? ''
    // The Arabic comma between the two pending titles, and no Latin comma where the list is.
    expect(text).toContain('الإشعارات، إشعارات الويب')
    expect(text).not.toContain('الإشعارات, إشعارات الويب')
    // Counts follow the numeral preference: granted 0 of 6, in Arabic-Indic digits. The digits sit
    // inside bidi isolates, so the assertion matches around them rather than on them.
    expect(text).toMatch(/مُنحت .*٠.* من .*٦/)
    expect(text).not.toMatch(/مُنحت .*0.* من/)
  })

  it('leaves the digits Latin for a reader who never chose a numeral system', () => {
    h.numerals = 'auto'
    h.snapshot = {
      data: { notifications: 'denied', push: 'denied' },
      isError: false,
      isLoading: false,
    }
    render(<PermissionCenter />)
    const text = document.body.textContent ?? ''
    expect(text).toMatch(/مُنحت .*0.* من .*6/)
    expect(text).not.toContain('٠')
    // The comma is punctuation, not digits: it stays Arabic either way.
    expect(text).toContain('الإشعارات، إشعارات الويب')
  })
})
