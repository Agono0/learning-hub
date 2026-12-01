/**
 * First run, empty states and gallery states (DSG-700, DSG-701, DSG-702).
 *
 * A new account opens on a working default layout with honest empty states, and sees a three step
 * tour that can be skipped and never repeats. An empty layout explains itself and offers three
 * starts chosen from what the account actually has. The template gallery has distinct loading,
 * empty and error states, and applying a template previews what will be created first.
 */

/** Three steps, each attached to a real control (DSG-700 rule 2). */
export const TOUR_STEPS = [
  { id: 'add-widget', anchor: 'customize-button' },
  { id: 'move-widget', anchor: 'widget-catalog' },
  { id: 'save-layout', anchor: 'save-button' },
] as const

export type TourStepId = (typeof TOUR_STEPS)[number]['id']

export interface TourState {
  step: TourStepId | null
  /** True once the user dismissed or finished it; the tour never repeats (rule 3). */
  seen: boolean
}

/** Users who arrive with imported data never see the tour (rule 5). */
export function shouldShowTour(input: {
  seen: boolean
  importedData: boolean
  placements: number
  returningAfterDelete: boolean
}): boolean {
  if (input.seen || input.importedData) return false
  if (input.returningAfterDelete) return false
  return input.placements > 0
}

/** Reduced motion keeps the steps and drops the highlight animation (rule 6). */
export function tourPresentation(reducedMotion: boolean): {
  animate: boolean
  highlight: 'pulse' | 'static-outline'
} {
  return reducedMotion
    ? { animate: false, highlight: 'static-outline' }
    : { animate: true, highlight: 'pulse' }
}

export type AccountSignals = {
  decks: number
  cards: number
  courses: number
  streakDays: number
}

export interface EmptySuggestion {
  id: 'template' | 'recommended-widget' | 'catalog'
  /** Widget type the suggestion creates, when it creates one. */
  widget?: string
}

/**
 * Suggestions depend on what the account has: no decks means no due-cards suggestion (rule 2), and
 * a template is always offered because it needs no data at all.
 */
export function emptySuggestions(signals: AccountSignals): EmptySuggestion[] {
  const suggestions: EmptySuggestion[] = [{ id: 'template' }]
  if (signals.cards > 0 || signals.decks > 0)
    suggestions.push({ id: 'recommended-widget', widget: 'due-cards' })
  else if (signals.courses > 0)
    suggestions.push({ id: 'recommended-widget', widget: 'course-progress' })
  suggestions.push({ id: 'catalog' })
  return suggestions
}

export interface EmptyLayoutState {
  /** Which surface to render: the guidance block, the skeleton, or the viewer line. */
  render: 'guidance' | 'skeleton' | 'viewer-line' | 'layout'
  /** Suggestions are hidden after dismissal while the catalog link stays (rule 7). */
  showSuggestions: boolean
  showCatalogLink: boolean
}

/** A layout with hidden widgets is not empty, and loading shows a skeleton, not the guidance. */
export function emptyLayoutState(input: {
  placements: number
  hidden: number
  loading: boolean
  canEdit: boolean
  dismissed: boolean
}): EmptyLayoutState {
  if (input.loading) return { render: 'skeleton', showSuggestions: false, showCatalogLink: false }
  const total = input.placements + input.hidden
  if (total > 0) return { render: 'layout', showSuggestions: false, showCatalogLink: false }
  if (!input.canEdit)
    return { render: 'viewer-line', showSuggestions: false, showCatalogLink: false }
  return { render: 'guidance', showSuggestions: !input.dismissed, showCatalogLink: true }
}

export type GalleryState = 'loading' | 'empty-filter' | 'error' | 'offline' | 'ready'

export interface GalleryView {
  state: GalleryState
  showClearFilters: boolean
  showRetry: boolean
  showMarketplaceLink: boolean
  showMarketplaceTemplates: boolean
}

/** Loading, an empty filter result and a failed built-in pack are three different states (rule 1 to 3). */
export function galleryView(input: {
  loading: boolean
  error: boolean
  filtersActive: boolean
  results: number
  online: boolean
}): GalleryView {
  if (input.loading)
    return {
      state: 'loading',
      showClearFilters: false,
      showRetry: false,
      showMarketplaceLink: false,
      showMarketplaceTemplates: false,
    }
  if (input.error)
    return {
      state: 'error',
      showClearFilters: false,
      showRetry: true,
      showMarketplaceLink: true,
      showMarketplaceTemplates: false,
    }
  if (input.results === 0 && input.filtersActive) {
    return {
      state: 'empty-filter',
      showClearFilters: true,
      showRetry: false,
      showMarketplaceLink: false,
      showMarketplaceTemplates: input.online,
    }
  }
  if (!input.online)
    return {
      state: 'offline',
      showClearFilters: false,
      showRetry: false,
      showMarketplaceLink: false,
      showMarketplaceTemplates: false,
    }
  return {
    state: 'ready',
    showClearFilters: false,
    showRetry: false,
    showMarketplaceLink: false,
    showMarketplaceTemplates: true,
  }
}

/** Applying previews first, and a template with prompts opens the prompt form instead (rule 5, rule 6). */
export function applyMode(template: {
  needsPrompts: boolean
}): 'prompt-form' | 'preview-then-create' {
  return template.needsPrompts ? 'prompt-form' : 'preview-then-create'
}
