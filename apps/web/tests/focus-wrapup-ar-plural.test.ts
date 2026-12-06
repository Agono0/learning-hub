/**
 * The wrap-up's minutes line in Arabic, which threw instead of rendering.
 *
 * `focus.wrapup.minutesValue` is a plain placeholder in English and an ICU plural in Arabic
 * (`catalogs/ar.ts`). The panel passed `formatNumber(...)`, a locale-formatted string, and the
 * formatter refuses that: a plural argument that is not a finite number throws MessageSyntaxError
 * (`packages/core/src/i18n/plural.ts`). English interpolates a string without complaint, so the
 * English looks were green while the Arabic ones died - in the UI shots run the throw during render
 * became a hydration mismatch (React #418) and the error boundary replaced the screen with its
 * generic failure copy (#3504, run 47542182401).
 *
 * The suite registers every catalog (`tests/setup/i18n-catalogs.ts`), so `ar` here is the same
 * catalog the app ships.
 */
import React from 'react'
import { renderToString } from 'react-dom/server'
import { describe, expect, it } from 'vitest'
import { WrapUpPanel } from '../src/components/focus/SessionOverlays'

/** A finished 21-minute session in a 45-minute day: both lines are plurals in Arabic. */
const wrapUp = {
  focusedSeconds: 21 * 60,
  breakSeconds: 0,
  breaks: 0,
  plannedMinutes: 25,
  todayTotalSeconds: 45 * 60,
  shortVersion: false,
}

const render = (locale: string) =>
  renderToString(
    React.createElement(WrapUpPanel, {
      wrapUp,
      locale,
      onSaveNote() {},
      onStartBreak() {},
      onStartAnother() {},
      onClose() {},
    }),
  ).replace(/<!-- -->/g, '')

describe('the wrap-up minutes line', () => {
  it('renders in Arabic rather than throwing on a formatted string', () => {
    const html = render('ar')
    // The raw key would mean the catalog never resolved; the throw would have stopped the render.
    expect(html).not.toContain('focus.wrapup.minutesValue')
  })

  it('renders the same line in English', () => {
    const html = render('en')
    expect(html).not.toContain('focus.wrapup.minutesValue')
  })
})
