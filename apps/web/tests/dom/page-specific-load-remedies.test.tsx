import React from 'react'
import { afterEach, describe, expect, it, vi } from 'vitest'
import { cleanup, render, screen } from '@testing-library/react'
import { LocalizedLoadFailure } from '@/components/LocalizedLoadFailure'
import { en } from '@learning-hub/core/i18n/catalogs/lanes/s4-english-leftovers'
import { ar } from '@learning-hub/core/i18n/catalogs/lanes/s4-english-leftovers.ar'

vi.mock('@/lib/use-app-translator', () => ({
  useAppTranslator: () => ({ t: (key: string) => key }),
}))
afterEach(cleanup)
describe('page-specific read remedies', () => {
  it.each(['projects', 'difficulty', 'physiology', 'motivation'])(
    'renders the %s promise and keeps retry',
    (page) => {
      const key = `s4.failure.remedy.${page}`
      const retry = vi.fn()
      render(
        <LocalizedLoadFailure
          error={new Error('private fragment')}
          what="data"
          remedy={en[key]}
          onRetry={retry}
        />,
      )
      expect(
        screen.getByText(new RegExp(en[key]!.replace(/[.*+?^${}()|[\]\\]/g, '\\$&'))),
      ).toBeTruthy()
      screen.getByRole('button').click()
      expect(retry).toHaveBeenCalledOnce()
      expect(document.body.textContent).not.toContain('private fragment')
      expect(ar[key]).toBeTruthy()
      expect(ar[key]).not.toBe(en[key])
    },
  )
})
