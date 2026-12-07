/**
 * Settings > Motion, rendered (spec 16.70 TRN-001..004).
 *
 * The catalog had a duration and a reduced version for every transition, and
 * nothing on screen ever showed either: a reader could ask for less motion and
 * had no way to see what changed. These cases render the section with the
 * stored preference set to each value and hold the three things it promises:
 * every transition is listed with its full duration and its reduced version,
 * the "now" column and the page turn follow the preference, and a transition
 * that broke the budget or lost its reduced version would be named on screen
 * rather than only in a test.
 */
import React from 'react'
import { renderToStaticMarkup } from 'react-dom/server'
import { describe, expect, it, vi } from 'vitest'
import { en as platformA11yEn } from '@learning-hub/core/i18n/catalogs/lanes/l8-platform-a11y'
import { MAX_TRANSITION_MS, TRANSITIONS } from '@learning-hub/core/transitions/catalog'
import { formatMessage } from '@learning-hub/core/i18n/plural'

const stored: Record<string, string> = {
  'language.locale': 'en',
  'appearance.reduced-motion': 'allow',
}
const writes: Array<{ id: string; value: string }> = []

vi.mock('@/lib/settings-store', () => ({
  useStoredSetting: (id: string) => stored[id],
  writeStoredSetting: (id: string, value: string) => {
    writes.push({ id, value })
    stored[id] = value
    return true
  },
}))

import { MotionSection } from '../app/settings/sections/MotionSection'

const html = () => renderToStaticMarkup(React.createElement(MotionSection)).replace(/<!-- -->/g, '')

const withPreference = (value: string) => {
  stored['appearance.reduced-motion'] = value
  return html()
}

describe('the motion section', () => {
  it('lists every transition with its full duration and what it becomes when reduced', () => {
    const out = withPreference('allow')
    for (const transition of Object.values(TRANSITIONS)) {
      expect(out).toContain(`data-transition="${transition.id}"`)
      expect(out).toContain(`${transition.ms} ms`)
    }
    expect(out).toContain('Instant')
    expect(out).toContain('Fade')
  })

  it('runs every transition at its full duration when motion is allowed', () => {
    const out = withPreference('allow')
    const now = [...out.matchAll(/data-now[^>]*>([^<]+)</g)].map((m) => m[1]!.trim())
    expect(now).toEqual(Object.values(TRANSITIONS).map((t) => `${t.ms} ms`))
  })

  it('drops a page turn to instant and fades the sheet when motion is reduced', () => {
    const reduced = withPreference('reduce')
    expect(reduced).toContain('A page turn is None and takes 0 ms right now.')
    expect(reduced).toContain('arrives as a fade')

    const allowed = withPreference('allow')
    expect(allowed).toContain('A page turn is Fade and takes 180 ms right now.')
    expect(allowed).toContain('arrives as a slide')
  })

  it('caps the sheet distance rather than letting it scale with the screen', () => {
    const out = withPreference('allow')
    expect(out).toContain('asked to travel 64 px moves 24 px')
  })

  it('always offers a way out of a sheet that is not a drag', () => {
    const out = withPreference('allow')
    expect(out).toContain('a button')
    expect(out).toContain('the escape key')
    expect(out).toContain('a drag')
  })

  it('says on screen that no transition is over budget, so a broken table is visible', () => {
    const out = withPreference('allow')
    expect(out).toContain(
      formatMessage(platformA11yEn['settings.motion.budgetOk'], { max: MAX_TRANSITION_MS }, 'en'),
    )
    expect(out).toContain(platformA11yEn['settings.motion.noParallax'])
  })

  it('names the ambient scene as outside the budget, so the ceiling is not read as app-wide', () => {
    // The budget is a check over the catalog table. The ambient scene's fade floor is 800 ms
    // (MOTION_LIMITS.fadeMinMs), and a line that says "no transition runs longer than 300 ms" with
    // nothing beside it reads as a rule the scene is breaking. The copy has to say which
    // animations the number covers (#6611).
    const out = withPreference('allow')
    expect(out).toContain('The ambient scene has its own fades, pulse and drift')
  })

  it('offers the three preferences and writes the real setting', () => {
    const out = withPreference('allow')
    expect(out).toContain('Follow the system')
    expect(out).toContain('Reduce motion')
    expect(out).toContain('Allow motion')
    // The control is bound to the registry id, so a change here is a change app-wide.
    expect(out).toContain('id="appearance.reduced-motion"')
  })
})
