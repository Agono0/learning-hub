import React from 'react'
import { renderToStaticMarkup } from 'react-dom/server'
import { describe, expect, it, vi } from 'vitest'
import { DeckPresetControls } from '../src/components/decks/DeckPresetControls'

vi.mock('@/lib/settings-store', () => ({ useStoredSetting: () => 'en' }))
vi.mock('@learning-hub/core/i18n/index', () => ({
  registerLaneCatalogs: () => {},
  createTranslator: () => ({
    t: (key: string) =>
      ({
        'l11b.preset.title': 'Deck option presets',
        'l11b.preset.choose': 'Choose a preset',
        'l11b.preset.choosePlaceholder': 'Keep current options',
        'l11b.preset.name': 'Preset name',
        'l11b.preset.saveCurrent': 'Save current options',
        'l11b.preset.previewReset': 'Preview reset',
        'l6.deckOptions.cap': 'Daily review limit',
        'l6.deckOptions.maxInterval': 'Longest gap between reviews (days)',
        'l6.deckOptions.hold': 'Hold back sibling cards (days)',
        'l6.deckOptions.order': 'New card order',
        'l6.deckOptions.orderAdded': 'In order added',
        'l6.deckOptions.orderRandom': 'Random',
        'l6.deckOptions.ignoreCap': 'Keep showing new cards after the limit',
        'l6.deckOptions.easyDays': 'Easy days',
        'l6.deckOptions.noLimit': 'No limit',
      })[key] ?? key,
    dir: 'ltr',
    locale: 'en',
  }),
}))

const noop = () => {}

/**
 * How many pressed-state toggles the panel renders, and what they are. The easy-days picker draws one
 * button per weekday (`weekdayDisplayOrder`, always 7), and DeckNotificationRoute draws one button per
 * notification choice (default / in-app / off, 3). The old expectation counted the weekday buttons
 * only, from before the notification route sat beside them, and never ran because the mock below was
 * missing `registerLaneCatalogs`. If this number changes, the panel gained or lost a toggle: read
 * which one before touching the constant.
 */
const EASY_DAY_TOGGLES = 7
const NOTIFICATION_ROUTE_TOGGLES = 3
const PRESSED_TOGGLES = EASY_DAY_TOGGLES + NOTIFICATION_ROUTE_TOGGLES

describe('DeckPresetControls', () => {
  it('renders preset selection, editable option fields and reset preview entry point', () => {
    const html = renderToStaticMarkup(
      React.createElement(DeckPresetControls, {
        deckId: 12,
        deckOptions: { maxReviewsPerDay: 40, newCardOrder: 'random' },
        presetId: null,
        onChanged: noop,
      }),
    )
    for (const text of [
      'Deck option presets',
      'Choose a preset',
      'Preset name',
      'Daily review limit',
      'New card order',
      'Easy days',
      'Save current options',
      'Preview reset',
    ])
      expect(html).toContain(text)
    expect((html.match(/aria-pressed/g) ?? []).length).toBe(PRESSED_TOGGLES)
  })
})
