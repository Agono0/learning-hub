/**
 * The hook for one more kind of searchable text (SRCH-1).
 *
 * Handwriting recognition (INK-1) is the first caller: a recognizer that wants its text found registers a provider
 * and the unified search reads it like any built-in kind, with the same folding, snippets, ranges, filters, caps and
 * state handling. A provider is a plain object, so nothing here knows about any one source.
 *
 * Rules a provider must meet, enforced by `validateProvider` rather than hoped for:
 * - `id` is lowercase letters, digits and hyphens, 3 to 32 characters, and unique; the kind it adds is `ext:<id>`.
 * - `labelKey` is a message key, in both locales, naming the kind on a result row and in the kind filter.
 * - `collect` returns plain rows with the text already extracted and already owner-checked. It must not log the
 *   query (it never receives it) and must not return rows the reader cannot open.
 * - `collect` is synchronous and cheap: it runs inside the search's time budget, and a provider that runs out of
 *   budget is reported as pending, not dropped silently.
 */
import type { ExtraKind, ExtraRow } from './unified'

export interface ExtraSourceProvider {
  id: string
  labelKey: string
  collect(): ExtraRow[]
}

const ID_PATTERN = /^[a-z][a-z0-9-]{2,31}$/

export function extraKindOf(id: string): ExtraKind {
  return `ext:${id}`
}

export type ProviderCheck =
  { ok: true } | { ok: false; reason: 'bad-id' | 'bad-label' | 'duplicate' }

export function validateProvider(
  provider: Pick<ExtraSourceProvider, 'id' | 'labelKey'>,
  existing: readonly Pick<ExtraSourceProvider, 'id'>[],
): ProviderCheck {
  if (!ID_PATTERN.test(provider.id)) return { ok: false, reason: 'bad-id' }
  if (provider.labelKey.trim() === '') return { ok: false, reason: 'bad-label' }
  if (existing.some((p) => p.id === provider.id)) return { ok: false, reason: 'duplicate' }
  return { ok: true }
}

export interface SourceRegistry {
  register(provider: ExtraSourceProvider): ProviderCheck
  unregister(id: string): boolean
  providers(): readonly ExtraSourceProvider[]
}

export function createSourceRegistry(): SourceRegistry {
  const list: ExtraSourceProvider[] = []
  return {
    register(provider) {
      const check = validateProvider(provider, list)
      if (check.ok) list.push(provider)
      return check
    },
    unregister(id) {
      const at = list.findIndex((p) => p.id === id)
      if (at === -1) return false
      list.splice(at, 1)
      return true
    },
    providers: () => [...list],
  }
}
