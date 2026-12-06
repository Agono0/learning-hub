/**
 * The cardiac HUD's recommendation speaks the page's language (#4014).
 *
 * The sentence was English inside an Arabic page because it never reached a catalog: the HUD
 * printed `metrics.recommendation` verbatim while the label beside it was already keyed. The code
 * the core result now carries is what the catalog entry is keyed on, so this asserts the whole
 * path: core code, catalog value, and the render.
 */
import { render } from '@testing-library/react'
import { afterEach, beforeEach, expect, it } from 'vitest'

import { CardiacCoherenceHUD } from '../../src/ui/CardiacCoherenceHUD'
import { ar as hudAr } from '@learning-hub/core/i18n/catalogs/lanes/s54-hud-keys.ar'
import { en as hudEn } from '@learning-hub/core/i18n/catalogs/lanes/s54-hud-keys'
import { registerCatalog } from '@learning-hub/core/i18n/catalogs/registry'

registerCatalog('ar', hudAr)

beforeEach(() => {
  window.localStorage.setItem('language.locale', JSON.stringify('ar'))
})

afterEach(() => {
  window.localStorage.removeItem('language.locale')
})

it('renders the Arabic recommendation and does not render the English one', () => {
  const { container } = render(<CardiacCoherenceHUD />)
  const text = container.textContent ?? ''

  // Both halves, because the failure this pins is a sentence in the wrong language: an assertion
  // on the Arabic text alone would pass on a component that printed both.
  expect(text).toContain(hudAr['s54.cardiac.recommend.no-signal'])
  expect(text).not.toContain(hudEn['s54.cardiac.recommend.no-signal'])
})
