/**
 * The answers a reader meets before naming a device, in Arabic.
 *
 * The panel asks `failureFacts` for the version question and shows what comes back. Three of those
 * answers were composed in code, so an Arabic reader met them in English on a screen whose whole
 * purpose is to say what the rules decide. They come from the `l8d-platform` lane now, and this
 * test drives the panel rather than the function: the sentence on screen is the lane's Arabic, and
 * the English it used to be is not on the screen at all.
 */
import React from 'react'
import { afterEach, describe, expect, it, vi } from 'vitest'
import { cleanup, fireEvent, render, screen } from '@testing-library/react'
import { createTranslator, registerCatalog } from '@learning-hub/core/i18n'
import { ar as arabic } from '@learning-hub/core/i18n/catalogs/ar'
import { ar as platformAr } from '@learning-hub/core/i18n/catalogs/lanes/l8d-platform.ar'
import { en as platformEn } from '@learning-hub/core/i18n/catalogs/lanes/l8d-platform'
import '@/ui/lane-catalogs/subsets/src-components--l8d-platform'

registerCatalog('ar', { ...arabic })
const ar = createTranslator('ar')

vi.mock('@/lib/use-app-translator', () => ({
  useAppTranslator: () => ({ locale: 'ar', dir: 'rtl', t: ar.t }),
}))

import { PlatformFailurePanel } from '../../src/components/PlatformFailurePanel'

const NO_PLATFORM = platformAr['platform.failure.fact.versionSupport.value.noPlatform']!
const NO_PLATFORM_EN = platformEn['platform.failure.fact.versionSupport.value.noPlatform']!

afterEach(() => cleanup())

describe('the platform failure panel in Arabic', () => {
  it('opens on the lane answer, not on the English it used to be', () => {
    render(<PlatformFailurePanel />)

    expect(screen.getByText(NO_PLATFORM)).toBeTruthy()
    expect(document.body.textContent ?? '').not.toContain(NO_PLATFORM_EN)
  })

  it('fills the platform name from the lane when a platform is chosen and the version is not', () => {
    render(<PlatformFailurePanel />)
    fireEvent.change(screen.getByLabelText(ar.t('platform.failure.platform')), {
      target: { value: 'ios' },
    })

    // The translator isolates the Latin platform name inside the Arabic sentence, so the two are
    // compared without the isolate marks rather than by their exact bytes.
    const strip = (text: string) => text.replace(/[\u2066-\u2069\u200e\u200f]/g, '')
    const expected = platformAr['platform.failure.fact.versionSupport.value.noVersion']!.replace(
      '{platform}',
      platformAr['platform.failure.option.ios']!,
    )
    expect(
      screen.getByText((_, element) => strip(element?.textContent ?? '') === expected),
    ).toBeTruthy()
  })
})
