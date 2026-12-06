'use client'

/**
 * The forms list as a place you search (FLS-001/FLS-002, spec 14.113).
 *
 * The box sits above the list, the sort menu beside it, and every row carries
 * the form's state badge. Closed and archived forms stay in the corpus under
 * their state: "did we ever have a form for that" is a search question too
 * (rule 3), so a form you cannot open is still a form you can find.
 *
 * The component owns no matching rule of its own. The server answers with the
 * filtered, ordered list and echoes the query it ran, so the empty state can
 * name exactly the words that found nothing (rule 6) instead of guessing at
 * what the reader typed a moment earlier.
 */
import React from 'react'
import { formatDate } from '@learning-hub/core/i18n'
import type { Translator } from '@learning-hub/core/i18n/index'
import { formStateKey, formStateTone, type FormListSort } from '@learning-hub/core/forms'
import { Badge, Button, EmptyState, SelectField, TextField } from '@/ui'
import './forms-lane-catalogs'
import { currentAppLocale } from '@/lib/app-locale'

/** One row as the list route returns it. */
export interface FormListRowView {
  id: string
  title: string
  state: string
  pageName?: string
  lastActivityAt?: string
  responseCount?: number
}

const SORTS: FormListSort[] = ['activity', 'name', 'created', 'responses']

/** A date the reader can read, in their own locale; a bad value is left out
 * rather than printed as `Invalid Date`. */
function whenText(value: string | undefined, locale: string): string {
  if (!value) return ''
  const at = new Date(value)
  if (Number.isNaN(at.getTime())) return ''
  return formatDate(at, locale, { dateStyle: 'medium' })
}

export function FormListSearch({
  t,
  locale = currentAppLocale(),
  forms,
  total,
  query,
  sort,
  selectedId,
  onQuery,
  onSort,
  onSelect,
}: {
  t: Translator['t']
  /** The reader's language, for dates. English until the workspace says otherwise. */
  locale?: string
  /** The forms that matched, already filtered and ordered by the server. */
  forms: FormListRowView[]
  /** How many forms the corpus holds before the query, for the count line. */
  total: number
  query: string
  sort: FormListSort
  /** The open form, or null when the list has no selection yet. */
  selectedId: string | null
  onQuery: (value: string) => void
  onSort: (value: FormListSort) => void
  onSelect: (id: string) => void
}) {
  const searching = query.trim().length > 0
  return (
    <section aria-labelledby="fls-title" className="space-y-3">
      <div className="flex flex-wrap items-end justify-between gap-2">
        <h2 id="fls-title" className="text-sm font-semibold">
          {t('l7.forms.list.search.label')}
        </h2>
        <p className="text-xs text-tertiary" aria-live="polite">
          {t('l7.forms.list.count', { shown: String(forms.length), total: String(total) })}
        </p>
      </div>
      <div className="grid gap-3 sm:grid-cols-[2fr_1fr]">
        <TextField
          label={t('l7.forms.list.search.label')}
          // The placeholder states the corpus: names only, never answers
          // (rule 2), so the box never implies it read a response.
          placeholder={t('l7.forms.list.search.placeholder')}
          hint={t('l7.forms.list.search.hint')}
          value={query}
          onChange={(e) => onQuery(e.target.value)}
          autoComplete="off"
          inputMode="search"
          type="search"
        />
        <SelectField
          label={t('l7.forms.list.sort.label')}
          value={sort}
          onChange={(e) => onSort(e.target.value as FormListSort)}
        >
          {SORTS.map((key) => (
            <option key={key} value={key}>
              {t(`l7.forms.list.sort.${key}`)}
            </option>
          ))}
        </SelectField>
      </div>

      {forms.length === 0 ? (
        searching ? (
          <EmptyState
            title={t('l7.forms.list.empty.title', { query: query.trim() })}
            action={
              <Button variant="secondary" onClick={() => onQuery('')}>
                {t('l7.forms.list.empty.clear')}
              </Button>
            }
          >
            {t('l7.forms.list.empty.body')}
          </EmptyState>
        ) : (
          <EmptyState title={t('l7.forms.list.none.title')}>
            {t('l7.forms.list.none.body')}
          </EmptyState>
        )
      ) : (
        <ul className="divide-y divide-neutral-200 dark:divide-(--hub-border)">
          {forms.map((form) => {
            const selected = form.id === selectedId
            const responses = form.responseCount ?? 0
            return (
              <li key={form.id}>
                <button
                  type="button"
                  onClick={() => onSelect(form.id)}
                  aria-current={selected ? 'true' : undefined}
                  className={
                    selected
                      ? 'flex w-full flex-wrap items-center gap-2 rounded-md bg-hub-accent-soft px-2 py-2 text-start'
                      : 'flex w-full flex-wrap items-center gap-2 rounded-md px-2 py-2 text-start hover:bg-neutral-100 dark:hover:bg-(--hub-panel-2)'
                  }
                >
                  <span className="font-medium" dir="auto">
                    {form.title}
                  </span>
                  {/* The state travels with the row, so a closed or archived
                      form never reads as an available one (rule 3). */}
                  <Badge tone={formStateTone(form.state)}>{t(formStateKey(form.state))}</Badge>
                  {selected ? (
                    <span className="text-xs text-tertiary">{t('l7.forms.list.open.here')}</span>
                  ) : null}
                  <span className="ms-auto flex flex-wrap items-center gap-2 text-xs text-tertiary">
                    <span dir="auto">
                      {form.pageName
                        ? t('l7.forms.list.page', { page: form.pageName })
                        : t('l7.forms.list.no.page')}
                    </span>
                    <span aria-hidden="true">·</span>
                    <span>
                      {t('l7.forms.list.activity', {
                        when: whenText(form.lastActivityAt, locale),
                      })}
                    </span>
                    <span aria-hidden="true">·</span>
                    <span>
                      {responses === 0
                        ? t('l7.forms.list.responses.none')
                        : t(
                            responses === 1
                              ? 'l7.forms.list.responses.one'
                              : 'l7.forms.list.responses.other',
                            {
                              count: responses,
                            },
                          )}
                    </span>
                  </span>
                </button>
              </li>
            )
          })}
        </ul>
      )}
      <p className="text-xs text-tertiary">{t('l7.forms.list.state.hint')}</p>
    </section>
  )
}
