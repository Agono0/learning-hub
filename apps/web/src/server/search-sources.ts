/**
 * The registry of extra searchable sources for the library search (SRCH-1). A recognizer (INK-1) or any other
 * source of text registers a provider here at start-up; the library route reads `searchSources.providers()` on every
 * search. The rules a provider must meet are in `@learning-hub/core/search/source-hook`.
 */
import { createSourceRegistry } from '@learning-hub/core/search/source-hook'
import { inkRegionsSourceProvider } from './ink-regions-source'

export const searchSources = createSourceRegistry()
searchSources.register(inkRegionsSourceProvider)
