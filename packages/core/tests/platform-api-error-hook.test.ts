import { describe, expect, it } from 'vitest'
import { presentApiError, clearedError, pageSuppliesCopy } from '../src/platform-api-error-hook'
import { classifyError } from '../src/errors'

describe('PLAT-993 API error presentation hook', () => {
  it('rule 1/2: the presented copy is core classification, not new copy', () => {
    const err = new TypeError('Failed to fetch')
    const shown = presentApiError(err, { online: false })
    const classified = classifyError(err, { online: false })
    expect(shown.code).toBe(classified.code)
    expect(shown.title).toBe(classified.title)
    expect(shown.recovery).toBe(classified.recovery)
  })

  it('acceptance 1: the same failure presents identically wherever it is shown', () => {
    const a = presentApiError(new Error('boom'), { online: true })
    const b = presentApiError(new Error('boom'), { online: true })
    expect(a).toEqual(b)
  })

  it('acceptance 2: a non-Error thrown value still classifies and presents', () => {
    const shown = presentApiError('nope', { online: true })
    expect(shown.code).toBeTruthy()
    expect(shown.title.length).toBeGreaterThan(0)
    expect(shown.recovery.length).toBeGreaterThan(0)
  })

  it('rule 3: the toast path is optional and defaults on', () => {
    expect(presentApiError(new Error('x')).showToast).toBe(true)
    expect(presentApiError(new Error('x'), { online: true, showToast: false }).showToast).toBe(
      false,
    )
  })

  it('acceptance 3: clearing returns the null-error state', () => {
    expect(clearedError()).toBeNull()
  })

  it('rule 4: pages never supply their own copy', () => {
    expect(pageSuppliesCopy()).toBe(false)
  })
})
