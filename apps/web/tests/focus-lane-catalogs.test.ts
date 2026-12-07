/**
 * The focus surface's own lanes resolve the failure sentence it paints.
 *
 * `s4.el.failure.loadTitle` lives in the `s4-english-leftovers` lane, and the focus surface's
 * manifest (`src/components/focus/focus-lanes.ts`) did not name that lane: `check:surface-lanes`
 * reported no violation, because the frame is reached through `localizedFailureText` and
 * `loadFailureNotice` rather than written as a literal in a focus file, and neither helper is a call
 * site the gate can attribute to this surface. So the omission was invisible until the sentence was
 * read on screen, where the fallback chain ends at the key.
 *
 * This registers exactly what the surface registers - `./focus-lane-catalogs`, which mirrors the
 * manifest - and asks for the sentence. A lane dropped from either list fails here.
 */
import { describe, expect, it } from 'vitest'
import { createTranslator } from '@learning-hub/core/i18n'
import '../src/components/focus/focus-lane-catalogs'

describe('the focus surface registers the lanes it paints', () => {
  it('resolves the s4 failure frame through the focus lanes alone', () => {
    const { t } = createTranslator('en')
    const sentence = t('s4.el.failure.loadTitle', { what: 'your sessions' })
    expect(sentence).not.toBe('s4.el.failure.loadTitle')
    expect(sentence).toContain('your sessions')
  })

  it('resolves the recovery sentence the frame is joined to', () => {
    const { t } = createTranslator('en')
    expect(t('s4.el.failure.recovery.offline')).not.toBe('s4.el.failure.recovery.offline')
  })
})
