'use client'
import React from 'react'
import { builtInGalleryTemplates, builtInLocale } from '@learning-hub/core/templates/builtins/index'
import { templateCard } from '@learning-hub/core/templates/gallery'
import type { Translate } from './SuggestionPanel'
import './pages-lane-catalogs'

const FALLBACK: Record<string, string> = {
  'pages.new.start.title': 'Start a page',
  'pages.new.start.hint':
    'A starter arrives with its sections, prompts and review steps already written. Nothing is locked: edit any of it.',
  'pages.new.start.blank': 'Blank page',
  'pages.new.start.blank-hint': 'Start empty and add blocks as you go.',
  'pages.new.start.close': 'Close',
  'pages.new.start.category': 'Category',
}

const t0: Translate = (key, params) => {
  const text = FALLBACK[key] ?? key
  if (!params) return text
  return Object.entries(params).reduce(
    (acc, [name, value]) => acc.replace(`{${name}}`, String(value)),
    text,
  )
}

export interface NewPageStarterPickerProps {
  open: boolean
  disabled?: boolean
  /** The starter chosen, or null for a blank page. The caller creates and opens the page. */
  onPick: (starterId: string | null) => void
  onClose: () => void
  /** The interface language, so an Arabic workspace is offered the Arabic starters. */
  locale?: string
  t?: Translate
}

/**
 * The choice a new page opens with (spec 04 PGS-124 rule 5, PGS-122): a blank page, or one of the
 * built-in starters.
 *
 * Before this, the new page button created `{ title: 'Untitled page' }` and the learner landed in an
 * empty body with no structure and no prompt about what to do next. The starters are static package
 * data, so this list renders without a request, and picking one is a single POST that returns a page
 * with its body already written.
 */
export function NewPageStarterPicker({
  open,
  disabled = false,
  onPick,
  onClose,
  locale,
  t = t0,
}: NewPageStarterPickerProps) {
  if (!open) return null
  const lang = builtInLocale(
    locale ?? (typeof navigator === 'undefined' ? 'en' : navigator.language),
  )
  // Cards, not raw templates: the card carries the categories the chip line shows.
  const starters = builtInGalleryTemplates(lang).map(templateCard)
  const classes =
    'min-h-11 w-full rounded-xl border border-neutral-200 px-3 py-2 text-start text-sm dark:border-neutral-700'
  return (
    <section
      role="dialog"
      aria-label={t('pages.new.start.title')}
      className="mt-3 rounded-2xl border border-neutral-200 p-3 dark:border-neutral-700"
      data-testid="new-page-starters"
    >
      <div className="mb-2 flex items-start justify-between gap-2">
        <div>
          <h2 className="font-medium">{t('pages.new.start.title')}</h2>
          <p className="mt-1 text-xs opacity-70">{t('pages.new.start.hint')}</p>
        </div>
        <button className="min-h-11 text-sm underline" onClick={onClose} type="button">
          {t('pages.new.start.close')}
        </button>
      </div>
      <ul className="m-0 grid list-none gap-2 p-0 sm:grid-cols-2">
        <li>
          <button
            type="button"
            className={classes}
            disabled={disabled}
            onClick={() => onPick(null)}
            data-testid="new-page-starter-blank"
          >
            <span className="block font-medium">{t('pages.new.start.blank')}</span>
            <span className="block text-xs opacity-70">{t('pages.new.start.blank-hint')}</span>
          </button>
        </li>
        {starters.map((starter) => (
          <li key={starter.id}>
            <button
              type="button"
              className={classes}
              disabled={disabled}
              onClick={() => onPick(starter.id)}
              data-testid={`new-page-starter-${starter.id}`}
            >
              <span className="block font-medium">{starter.title}</span>
              <span className="block text-xs opacity-70">{starter.description}</span>
              <span className="mt-1 block text-xs opacity-60">
                {t('pages.new.start.category')}: {starter.categories.join(', ')}
              </span>
            </button>
          </li>
        ))}
      </ul>
    </section>
  )
}
