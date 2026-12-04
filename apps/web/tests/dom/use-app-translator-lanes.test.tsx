/**
 * The lane recovery path: a key that rendered as itself must swap for its word once the lane
 * lands, on a component whose only state is `useStoredSetting`.
 *
 * That component shape is the one the old recovery lost. `announceLanesLoaded` used to only
 * dispatch the settings-changed event, and the event handler re-read the same stored value, so
 * React bailed out of the render and the raw key stayed on screen for good. The announcement now
 * also bumps a catalogs version that `useAppTranslator` subscribes to, which forces the render
 * the event could not.
 *
 * Both translator shapes are probed: the default one (no lane list, fed by `loadEveryLane`) and a
 * surface's own `layerCatalogs` view (fed by the surface's `ensureLanes`, the
 * `useReadingTranslator` shape). `registerLaneCatalogs` is the same in-place merge the real
 * loaders end in, so registering a lane and announcing is what landing its chunk does.
 */
import React from 'react'
import { describe, expect, it } from 'vitest'
import { act, render, screen } from '@testing-library/react'
import { layerCatalogs, registerLaneCatalogs } from '@learning-hub/core/i18n'
import { useStoredSetting } from '../../src/lib/settings-store'
import { announceLanesLoaded, useAppTranslator } from '../../src/lib/use-app-translator'

const KEY = 'probeLane.recovery.word'
const WORD = 'the probe word'

/** The repro shape: no state of its own, no lane list, the stored locale as its only input. */
function DefaultProbe() {
  const locale = useStoredSetting<string>('language.locale')
  const { t } = useAppTranslator(locale)
  return <p data-testid="default-probe">{t(KEY)}</p>
}

/** A module-level view, the way a surface holds it (`useReadingTranslator`). */
const SURFACE_VIEW = layerCatalogs({ en: {} })

/** The surface shape: its own catalog view, loaded by its own `ensureLanes` call. */
function SurfaceProbe() {
  const { t } = useAppTranslator('en', SURFACE_VIEW)
  return <p data-testid="surface-probe">{t(KEY)}</p>
}

describe('the lane recovery path', () => {
  it('swaps a raw key for its word on a useStoredSetting-only component once the lane lands', () => {
    render(
      <>
        <DefaultProbe />
        <SurfaceProbe />
      </>,
    )
    // The lane has not landed: both shapes render the key itself, the documented fallback.
    expect(screen.getByTestId('default-probe').textContent).toBe(KEY)
    expect(screen.getByTestId('surface-probe').textContent).toBe(KEY)

    act(() => {
      registerLaneCatalogs({ 'probe-lane': { [KEY]: WORD } })
      announceLanesLoaded()
    })

    expect(screen.getByTestId('default-probe').textContent).toBe(WORD)
    expect(screen.getByTestId('surface-probe').textContent).toBe(WORD)
  })
})
