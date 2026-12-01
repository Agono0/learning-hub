/**
 * Widget presets and quick add (spec 06.06 DSG-506): presets validated like placements, quick add
 * from local counts only, and a deleted source degrading to an unbound widget with a note.
 */
import { describe, expect, it } from 'vitest'
import {
  addFromPreset,
  catalogHeader,
  registerPresets,
  resetUsage,
  validatePreset,
  type PresetScope,
  type WidgetPreset,
} from '../src/designer/presets'

const scope: PresetScope = {
  knownWidgets: ['due-cards', 'streak', 'quote', 'timer'],
  bindingWidgets: { 'due-cards': ['database', 'view'] },
  sources: [
    { id: 'db-decks', kind: 'database', name: 'Decks', readable: true, properties: ['deck'] },
  ],
}

function preset(over: Partial<WidgetPreset> = {}): WidgetPreset {
  return { id: 'due-bio', name: 'Due cards, Biology', widget: 'due-cards', config: {}, ...over }
}

describe('preset validation (DSG-506 rule 1)', () => {
  it('accepts a preset with a binding the widget takes', () => {
    expect(
      validatePreset(preset({ config: { binding: { kind: 'database', id: 'db-decks' } } }), scope),
    ).toEqual({ ok: true })
  })

  it('refuses an unknown widget', () => {
    expect(validatePreset(preset({ widget: 'flashcards' }), scope)).toMatchObject({
      ok: false,
      problem: { code: 'unknown_widget', path: 'widget' },
    })
  })

  it('refuses a preset with no name', () => {
    expect(validatePreset(preset({ name: ' ' }), scope)).toMatchObject({
      ok: false,
      problem: { code: 'missing_name' },
    })
  })

  it('refuses a widget that needs a binding when the preset has none', () => {
    expect(validatePreset(preset(), scope)).toMatchObject({
      ok: false,
      problem: { code: 'binding_required', path: 'config.binding' },
    })
  })

  it('refuses a binding of a kind the widget does not accept', () => {
    expect(
      validatePreset(preset({ config: { binding: { kind: 'metric', id: 'm1' } } }), scope),
    ).toMatchObject({ ok: false, problem: { code: 'binding_invalid' } })
  })

  it('lets a widget without binding requirements through untouched', () => {
    expect(validatePreset(preset({ id: 's', widget: 'streak', config: {} }), scope)).toEqual({
      ok: true,
    })
  })
})

describe('registering presets (DSG-506 rule 1)', () => {
  it('refuses a second preset with the same id and keeps the first', () => {
    const bound = { binding: { kind: 'database', id: 'db-decks' } }
    const { accepted, refused } = registerPresets(
      [preset({ config: bound }), preset({ name: 'Again', config: bound })],
      scope,
    )
    expect(accepted.map((entry) => entry.name)).toEqual(['Due cards, Biology'])
    expect(refused[0]).toMatchObject({ id: 'due-bio', problem: { code: 'duplicate_id' } })
  })
})

describe('quick add and recent (DSG-506 rules 3, 4, 6)', () => {
  const usage = {
    counts: { timer: 9, quote: 4, streak: 4, 'due-cards': 2, gone: 99 },
    recent: ['quote', 'timer', 'streak', 'unknown-widget'],
  }

  it('takes the four most used known widgets, ties by name', () => {
    const { quickAdd } = catalogHeader(usage, scope.knownWidgets)
    expect(quickAdd).toEqual(['timer', 'quote', 'streak', 'due-cards'])
  })

  it('lists recent widgets after quick add without repeating one', () => {
    const { quickAdd, recent } = catalogHeader(usage, scope.knownWidgets)
    expect(recent).toEqual([])
    expect(quickAdd).not.toContain('gone')
  })

  it('caps recent at four', () => {
    const { recent } = catalogHeader(
      { counts: { timer: 1 }, recent: ['quote', 'streak', 'due-cards', 'timer'] },
      scope.knownWidgets,
    )
    expect(recent).toEqual(['quote', 'streak', 'due-cards'])
  })

  it('resets usage to nothing', () => {
    expect(resetUsage()).toEqual({ counts: {}, recent: [] })
  })
})

describe('adding from a preset (DSG-506 rule 5)', () => {
  it('adds the widget as it is when the source still exists', () => {
    const result = addFromPreset(
      preset({ config: { binding: { kind: 'database', id: 'db-decks' }, limit: 10 } }),
      scope,
    )
    expect(result).toEqual({
      ok: true,
      widget: 'due-cards',
      config: { binding: { kind: 'database', id: 'db-decks' }, limit: 10 },
      note: null,
    })
  })

  it('adds it unbound with a note when the source is gone', () => {
    const result = addFromPreset(
      preset({ config: { binding: { kind: 'database', id: 'db-deleted' }, limit: 10 } }),
      scope,
    )
    expect(result).toEqual({
      ok: true,
      widget: 'due-cards',
      config: { limit: 10 },
      note: 'source_gone',
    })
  })

  it('refuses an unknown widget instead of adding something broken', () => {
    expect(addFromPreset(preset({ widget: 'flashcards' }), scope)).toMatchObject({
      ok: false,
      problem: { code: 'unknown_widget' },
    })
  })
})
