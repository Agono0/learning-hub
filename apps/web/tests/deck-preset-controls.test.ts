import React from 'react'
import { renderToStaticMarkup } from 'react-dom/server'
import { describe, expect, it, vi } from 'vitest'
import { DeckPresetControls } from '../src/components/decks/DeckPresetControls'

vi.mock('@/lib/settings-store', () => ({ useStoredSetting: () => 'en' }))
vi.mock('@learning-hub/core/i18n/index', () => ({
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
    expect((html.match(/aria-pressed/g) ?? []).length).toBe(7)
  })
})
