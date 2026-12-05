import React from 'react'
import { act, cleanup, render } from '@testing-library/react'
import { afterEach, beforeEach, describe, expect, it } from 'vitest'
import { TranslationLintReport } from '@/components/diagnostics/TranslationLintReport'

function show(lang: 'en' | 'ar', errorCount: number, warningCount: number) {
  window.localStorage.setItem('language.locale', JSON.stringify(lang))
  // The digits follow the stored numerals preference now, not a hardcoded locale, so the Arabic
  // digit assertions below ask for them.
  if (lang === 'ar') window.localStorage.setItem('language.numerals', JSON.stringify('arab'))
  return render(
    <TranslationLintReport
      total={1}
      errorCount={errorCount}
      warningCount={warningCount}
      laneCount={2}
      lanes={[]}
      findings={[]}
    />,
  )
}

describe('translation lint report counts', () => {
  beforeEach(() => window.localStorage.clear())
  afterEach(cleanup)

  it('says one warning, not "1 warnings", and many in the plural', async () => {
    let view: ReturnType<typeof show>
    await act(async () => {
      view = show('en', 1, 1)
    })
    expect(view!.container.textContent).toContain('1 warning')
    expect(view!.container.textContent).not.toContain('1 warnings')
    expect(view!.container.textContent).toContain('1 error that blocks a build')
    cleanup()
    await act(async () => {
      view = show('en', 3, 3)
    })
    expect(view!.container.textContent).toContain('3 warnings')
    expect(view!.container.textContent).toContain('3 errors that block a build')
  })

  it.each([
    [1, 'تحذير واحد'],
    [2, 'تحذيران'],
    [3, '٣ تحذيرات'],
    [11, '١١ تحذيرًا'],
  ])('uses the Arabic plural form for %i warnings', async (n, expected) => {
    let view: ReturnType<typeof show>
    await act(async () => {
      view = show('ar', 1, n)
    })
    expect(view!.container.textContent).toContain(expected)
  })
})
