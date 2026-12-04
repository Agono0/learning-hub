'use client'

/**
 * The filter bar on `/inbox` (spec 17.22, QRY-002).
 *
 * One line of text narrows the tab that is open. The grammar is the search grammar, parsed by the
 * same `parseSearchQuery`, so `tag:biology before:2026-03-01` means on this page exactly what it
 * means in search. A word the parser does not know, or a value it cannot read, is reported here and
 * not searched as text: a person who typed `kind:cats` asked a question, and answering a different
 * one silently is worse than saying it was not understood. A filter this list cannot apply is named
 * for the same reason.
 */
import { useEffect, useMemo, useState } from 'react'

import {
  ignoredFilters,
  parseSearchQuery,
  type ParsedQuery,
} from '@learning-hub/core/capture/filter-syntax'
import { useStoredSetting } from '@/lib/settings-store'
import { Button, Callout, TextField } from '@/ui'
import { useAppTranslator } from '@/lib/use-app-translator'
import '../capture-lane-catalogs'

export function InboxFilterBar({ onParsed }: { onParsed: (parsed: ParsedQuery | null) => void }) {
  const locale = useStoredSetting<string>('language.locale')
  const { t } = useAppTranslator(locale)
  const [query, setQuery] = useState('')

  const parsed = useMemo(() => (query.trim() === '' ? null : parseSearchQuery(query)), [query])
  useEffect(() => {
    onParsed(parsed)
  }, [parsed, onParsed])

  const ignored = parsed === null ? [] : ignoredFilters(parsed)
  const active =
    parsed !== null &&
    (parsed.terms.length > 0 || parsed.filters.length > 0 || parsed.phrases.length > 0)

  return (
    <div className="space-y-2">
      <div className="flex flex-wrap items-end gap-2">
        <TextField
          label={t('capture.filter.label')}
          placeholder={t('capture.filter.placeholder')}
          value={query}
          onChange={(e) => setQuery(e.target.value)}
          hint={t('capture.filter.hint')}
        />
        {active && (
          <Button variant="ghost" onClick={() => setQuery('')}>
            {t('capture.filter.clear')}
          </Button>
        )}
      </div>
      {parsed !== null && parsed.problems.length > 0 && (
        <Callout tone="warning">
          <ul className="space-y-1">
            {parsed.problems.map((problem, index) => (
              <li key={`${problem.type}-${index}`}>
                {problem.type === 'unknown-key'
                  ? `${t('capture.filter.unknownKey')}: ${problem.key}`
                  : `${t('capture.filter.badValue')}: ${problem.key}:${problem.value}`}
              </li>
            ))}
          </ul>
        </Callout>
      )}
      {ignored.length > 0 && (
        <p className="text-xs opacity-70">
          {t('capture.filter.notApplied')}:{' '}
          {ignored.map((filter) => `${filter.key}:${filter.value}`).join(', ')}
        </p>
      )}
    </div>
  )
}
