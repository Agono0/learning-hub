/** First run, empty states and gallery states (DSG-700 to 702). */
import { describe, expect, it } from 'vitest'
import {
  TOUR_STEPS,
  applyMode,
  emptyLayoutState,
  emptySuggestions,
  galleryView,
  shouldShowTour,
  tourPresentation,
} from '../src/designer/onboarding'

describe('tour', () => {
  it('has three steps anchored to real controls', () => {
    expect(TOUR_STEPS.map((s) => s.id)).toEqual(['add-widget', 'move-widget', 'save-layout'])
  })

  it('never repeats and never runs for imported data', () => {
    expect(
      shouldShowTour({
        seen: false,
        importedData: false,
        placements: 4,
        returningAfterDelete: false,
      }),
    ).toBe(true)
    expect(
      shouldShowTour({
        seen: true,
        importedData: false,
        placements: 4,
        returningAfterDelete: false,
      }),
    ).toBe(false)
    expect(
      shouldShowTour({
        seen: false,
        importedData: true,
        placements: 4,
        returningAfterDelete: false,
      }),
    ).toBe(false)
    expect(
      shouldShowTour({
        seen: false,
        importedData: false,
        placements: 0,
        returningAfterDelete: true,
      }),
    ).toBe(false)
  })

  it('keeps the steps and drops the animation under reduced motion', () => {
    expect(tourPresentation(true)).toEqual({ animate: false, highlight: 'static-outline' })
    expect(tourPresentation(false).animate).toBe(true)
  })
})

describe('empty layout', () => {
  it('offers suggestions that match what the account has', () => {
    expect(
      emptySuggestions({ decks: 0, cards: 0, courses: 0, streakDays: 0 }).map((s) => s.id),
    ).toEqual(['template', 'catalog'])
    expect(emptySuggestions({ decks: 2, cards: 0, courses: 0, streakDays: 0 })[1]).toEqual({
      id: 'recommended-widget',
      widget: 'due-cards',
    })
    expect(emptySuggestions({ decks: 0, cards: 0, courses: 1, streakDays: 3 })[1].widget).toBe(
      'course-progress',
    )
  })

  it('shows a skeleton while loading and never the guidance', () => {
    expect(
      emptyLayoutState({ placements: 0, hidden: 0, loading: true, canEdit: true, dismissed: false })
        .render,
    ).toBe('skeleton')
  })

  it('treats a layout with only hidden widgets as not empty', () => {
    expect(
      emptyLayoutState({
        placements: 0,
        hidden: 2,
        loading: false,
        canEdit: true,
        dismissed: false,
      }).render,
    ).toBe('layout')
  })

  it('gives a viewer a line without edit actions, and keeps the catalog link after dismissal', () => {
    expect(
      emptyLayoutState({
        placements: 0,
        hidden: 0,
        loading: false,
        canEdit: false,
        dismissed: false,
      }).render,
    ).toBe('viewer-line')
    expect(
      emptyLayoutState({
        placements: 0,
        hidden: 0,
        loading: false,
        canEdit: true,
        dismissed: true,
      }),
    ).toEqual({
      render: 'guidance',
      showSuggestions: false,
      showCatalogLink: true,
    })
  })
})

describe('gallery', () => {
  it('separates loading, empty filter and error', () => {
    expect(
      galleryView({ loading: true, error: false, filtersActive: true, results: 0, online: true })
        .state,
    ).toBe('loading')
    expect(
      galleryView({ loading: false, error: true, filtersActive: true, results: 0, online: true }),
    ).toMatchObject({
      state: 'error',
      showRetry: true,
      showMarketplaceLink: true,
    })
    const empty = galleryView({
      loading: false,
      error: false,
      filtersActive: true,
      results: 0,
      online: true,
    })
    expect(empty).toMatchObject({ state: 'empty-filter', showClearFilters: true })
  })

  it('keeps built-in templates offline and hides marketplace ones with a note', () => {
    const offline = galleryView({
      loading: false,
      error: false,
      filtersActive: false,
      results: 5,
      online: false,
    })
    expect(offline.state).toBe('offline')
    expect(offline.showMarketplaceTemplates).toBe(false)
    expect(
      galleryView({ loading: false, error: false, filtersActive: false, results: 5, online: true })
        .showMarketplaceTemplates,
    ).toBe(true)
  })

  it('opens the prompt form for a template that needs values', () => {
    expect(applyMode({ needsPrompts: true })).toBe('prompt-form')
    expect(applyMode({ needsPrompts: false })).toBe('preview-then-create')
  })
})
