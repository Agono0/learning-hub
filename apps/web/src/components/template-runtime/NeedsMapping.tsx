'use client'

/**
 * The learner's choice for each deck or plan a template names (spec 49, VTB-420 rules 2 to 4).
 * One row per reference: pick one of your own decks or skip. A skipped reference is stored as
 * `null`, and the widgets that use it show an empty state. Plans (blueprints) have no list here
 * yet, so they only offer skip.
 */
import React from 'react'
import {
  contentMapKey,
  type ContentMapping,
  type ContentRef,
} from '@learning-hub/core/template-package'
import { SelectField } from '@/ui'
import { LocalizedLoadFailure } from '@/components/LocalizedLoadFailure'
import './template-runtime-lane-catalogs'

type T = (key: string, params?: Record<string, string | number>) => string

export interface DeckOption {
  id: string
  name: string
}

export function NeedsMapping({
  content,
  decks,
  decksError,
  onRetryDecks,
  mapping,
  onChange,
  t,
}: {
  content: readonly ContentRef[]
  decks: readonly DeckOption[]
  /** The deck read failed: the empty list is not evidence that the learner has no decks. */
  decksError?: unknown
  onRetryDecks?: () => void
  mapping: ContentMapping
  onChange: (next: ContentMapping) => void
  t: T
}) {
  if (content.length === 0) return null
  return (
    <div className="space-y-2" data-testid="needs-mapping">
      <h4 className="text-sm font-semibold">{t('l11d.map.title')}</h4>
      <p className="text-xs text-tertiary">{t('l11d.map.hint')}</p>
      {decks.length === 0 &&
        (decksError ? (
          <LocalizedLoadFailure
            error={decksError}
            what={t('l11d.map.title')}
            onRetry={onRetryDecks}
          />
        ) : (
          <p className="text-xs text-tertiary">{t('l11d.map.noDecks')}</p>
        ))}
      {content.map((c) => {
        const key = contentMapKey(c)
        const value = mapping[key]
        return (
          <SelectField
            key={key}
            label={t(c.kind === 'deck' ? 'l11d.map.deck' : 'l11d.map.blueprint', { name: c.ref })}
            value={typeof value === 'string' ? value : value === null ? '' : '__unset'}
            onChange={(e) => {
              const v = e.target.value
              if (v === '__unset') {
                const { [key]: _drop, ...rest } = mapping
                onChange(rest)
              } else onChange({ ...mapping, [key]: v === '' ? null : v })
            }}
          >
            <option value="__unset">{t('l11d.map.choose')}</option>
            <option value="">{t('l11d.map.skip')}</option>
            {c.kind === 'deck' &&
              decks.map((d) => (
                <option key={d.id} value={d.id}>
                  {d.name}
                </option>
              ))}
          </SelectField>
        )
      })}
    </div>
  )
}
