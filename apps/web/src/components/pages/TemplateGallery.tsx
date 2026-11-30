'use client'
import React, { useCallback, useEffect, useMemo, useState } from 'react'
import { apiGet, apiSend } from '@/lib/transport'
import {
  categoryCounts,
  emptyRequiredFields,
  formComplete,
  formValues,
  searchTemplates,
  templateCategoryKeys,
  variableFields,
  type GalleryTemplate,
  type TemplateCard,
  type VariableField,
} from '@learning-hub/core/templates/gallery'
import { templateFormVariables } from '@learning-hub/core/templates/variables'
import type { Translate } from './SuggestionPanel'

const FALLBACK: Record<string, string> = {
  'template.gallery.title': 'Templates',
  'template.gallery.search': 'Search templates',
  'template.gallery.search-placeholder': 'Title, description or category',
  'template.gallery.all': 'All',
  'template.gallery.category.study': 'Study',
  'template.gallery.category.courses': 'Courses',
  'template.gallery.category.exam-prep': 'Exam prep',
  'template.gallery.category.projects': 'Projects',
  'template.gallery.category.journals': 'Journals',
  'template.gallery.category.reading': 'Reading',
  'template.gallery.category.planning': 'Planning',
  'template.gallery.category.personal': 'Yours',
  'template.gallery.built-in': 'Built in',
  'template.gallery.use': 'Use template',
  'template.gallery.delete': 'Delete template',
  'template.gallery.empty-query': 'No template matches {query}.',
  'template.gallery.clear': 'Clear the search',
  'template.gallery.empty-category': 'No template in this category yet.',
  'template.gallery.empty': 'No templates yet. Save a page as a template to start.',
  'template.gallery.disabled': 'This template cannot be used: {reason}',
  'template.gallery.failed-load': 'The templates could not be loaded.',
  'template.gallery.failed-use': 'The page was not created. Your values are still here.',
  'template.gallery.created': 'Created {title}.',
  'template.gallery.deleted': 'Template deleted.',
  'template.gallery.failed-delete': 'That template did not delete.',
  'template.gallery.form-title': 'Fill in {title}',
  'template.gallery.field-missing': '{label} needs a value.',
  'template.gallery.create': 'Create page',
  'template.gallery.cancel': 'Cancel',
  'template.gallery.reset': 'Forget the last values',
  'template.gallery.save-title': 'Save this page as a template',
  'template.gallery.save-name': 'Template name',
  'template.gallery.save': 'Save as template',
  'template.gallery.saved': 'Saved {title} as a template.',
  'template.gallery.failed-save': 'That page was not saved as a template.',
  'template.save.too-large':
    'This page has {count} descendants, more than the {limit} a template may hold.',
  'template.create.required': 'Fill in the required fields: {fields}.',
  'template.gallery.editor.page': 'Page title',
  'template.gallery.editor.person': 'Person name',
}

const t0: Translate = (key, params) => {
  const text = FALLBACK[key] ?? key
  if (!params) return text
  return Object.entries(params).reduce(
    (acc, [name, value]) => acc.replace(`{${name}}`, String(value)),
    text,
  )
}

/** The message id a failed call named, so the server's own wording is what the person reads. */
function serverMessage(
  error: unknown,
): { key: string; params: Record<string, string | number> } | null {
  const detail = (error as { detail?: Record<string, unknown> } | null)?.detail
  const key = detail && typeof detail.messageId === 'string' ? detail.messageId : null
  if (!key) return null
  const params: Record<string, string | number> = {}
  if (Array.isArray(detail?.fields)) params.fields = detail.fields.join(', ')
  if (typeof detail?.count === 'number') params.count = detail.count
  if (typeof detail?.limit === 'number') params.limit = detail.limit
  return { key, params }
}

/** The form shown while a template is being used. */
export interface TemplateFormState {
  templateId: string
  title: string
  fields: VariableField[]
}

export interface TemplateGalleryViewProps {
  cards?: TemplateCard[]
  counts?: Record<string, number>
  category?: string
  query?: string
  columns?: number
  form?: TemplateFormState | null
  saveName?: string
  notice?: string | null
  error?: string | null
  onQueryChange?: (query: string) => void
  onCategoryChange?: (category: string) => void
  onUse?: (id: string) => void
  onDelete?: (id: string) => void
  onCloseForm?: () => void
  onFieldChange?: (name: string, value: string) => void
  onCreate?: () => void
  onReset?: () => void
  onSaveNameChange?: (name: string) => void
  onSaveFromPage?: () => void
  t?: Translate
}

function chunks<T>(items: readonly T[], size: number): T[][] {
  const rows: T[][] = []
  for (let at = 0; at < items.length; at += size) rows.push(items.slice(at, at + size))
  return rows
}

/**
 * The template gallery (spec 04 PGS-006, PGS-124): category chips with counts, a search field, a grid
 * of cards whose accessible name states the category, the variable form a template asks for, and the
 * save-this-page-as-a-template action. A card from a pack that failed validation is disabled with
 * the reason read out, never hidden.
 */
export function TemplateGalleryView({
  cards = [],
  counts = {},
  category = '',
  query = '',
  columns = 3,
  form = null,
  saveName = '',
  notice = null,
  error = null,
  onQueryChange,
  onCategoryChange,
  onUse,
  onDelete,
  onCloseForm,
  onFieldChange,
  onCreate,
  onReset,
  onSaveNameChange,
  onSaveFromPage,
  t = t0,
}: TemplateGalleryViewProps) {
  const chips = ['', ...templateCategoryKeys()]
  const missing = form ? emptyRequiredFields(form.fields) : []
  const rows = chunks(cards, Math.max(1, columns))

  return (
    <section className="mt-6 space-y-3" data-testid="template-gallery">
      <h2 className="font-medium">{t('template.gallery.title')}</h2>
      {error ? (
        <p role="alert" className="text-sm text-rose-600" data-testid="template-gallery-error">
          {error}
        </p>
      ) : null}
      <label className="block text-sm">
        <span>{t('template.gallery.search')}</span>
        <input
          type="search"
          className="mt-1 min-h-11 w-full rounded border px-3"
          placeholder={t('template.gallery.search-placeholder')}
          value={query}
          onChange={(event) => onQueryChange?.(event.target.value)}
          data-testid="template-gallery-search"
        />
      </label>
      <div role="group" aria-label={t('template.gallery.title')} className="flex flex-wrap gap-2">
        {chips.map((chip) => (
          <button
            key={chip || 'all'}
            type="button"
            aria-pressed={category === chip ? 'true' : 'false'}
            className="min-h-11 rounded border px-3 text-sm"
            onClick={() => onCategoryChange?.(chip)}
          >
            {chip === ''
              ? t('template.gallery.all')
              : `${t(`template.gallery.category.${chip}`)} (${counts[chip] ?? 0})`}
          </button>
        ))}
      </div>
      {cards.length === 0 ? (
        <div role="status" className="text-sm" data-testid="template-gallery-empty">
          {query.trim().length > 0 ? (
            <>
              <p>{t('template.gallery.empty-query', { query })}</p>
              <button
                type="button"
                className="mt-1 min-h-11 rounded border px-3 text-sm"
                onClick={() => onQueryChange?.('')}
              >
                {t('template.gallery.clear')}
              </button>
            </>
          ) : category.length > 0 ? (
            <p>{t('template.gallery.empty-category')}</p>
          ) : (
            <p>{t('template.gallery.empty')}</p>
          )}
        </div>
      ) : (
        <div role="grid" aria-rowcount={rows.length} className="space-y-2">
          {rows.map((row, rowIndex) => (
            <div role="row" key={`row-${rowIndex}`} className="grid gap-2 sm:grid-cols-3">
              {row.map((card) => {
                const label = `${t('template.gallery.use')}: ${card.title}, ${card.categories
                  .map((name) => t(`template.gallery.category.${name}`))
                  .join(', ')}`
                return (
                  <div role="gridcell" key={card.id} className="rounded border p-3">
                    <p className="text-sm font-medium">{card.title}</p>
                    <p className="text-xs opacity-70">
                      {card.categories
                        .map((name) => t(`template.gallery.category.${name}`))
                        .join(', ')}
                      {card.builtIn ? ` - ${t('template.gallery.built-in')}` : ''}
                    </p>
                    {card.description.length > 0 ? (
                      <p className="mt-1 text-xs">{card.description}</p>
                    ) : null}
                    <pre className="mt-2 max-h-24 overflow-hidden whitespace-pre-wrap text-xs opacity-80">
                      {card.preview}
                    </pre>
                    <button
                      type="button"
                      aria-label={label}
                      disabled={card.disabledReason !== null}
                      className="mt-2 min-h-11 rounded border px-3 text-sm"
                      onClick={() => onUse?.(card.id)}
                    >
                      {t('template.gallery.use')}
                    </button>
                    {card.disabledReason !== null ? (
                      <p className="mt-1 text-xs text-amber-700">
                        {t('template.gallery.disabled', { reason: card.disabledReason })}
                      </p>
                    ) : null}
                    <button
                      type="button"
                      className="mt-1 min-h-11 rounded border px-3 text-xs"
                      onClick={() => onDelete?.(card.id)}
                    >
                      {t('template.gallery.delete')}
                    </button>
                  </div>
                )
              })}
            </div>
          ))}
        </div>
      )}
      {form ? (
        <form
          className="space-y-2 rounded border p-3"
          data-testid="template-variable-form"
          onSubmit={(event) => {
            event.preventDefault()
            if (formComplete(form.fields)) onCreate?.()
          }}
        >
          <h3 className="text-sm font-medium">
            {t('template.gallery.form-title', { title: form.title })}
          </h3>
          {form.fields.map((field) => {
            const invalid = missing.includes(field.name)
            return (
              <label key={field.name} className="block text-sm">
                <span>
                  {field.label}
                  {field.required ? (
                    <span aria-hidden="true" className="text-rose-600">
                      {' '}
                      *
                    </span>
                  ) : null}
                </span>
                <input
                  type={
                    field.editor === 'date' ? 'date' : field.editor === 'number' ? 'number' : 'text'
                  }
                  className="mt-1 min-h-11 w-full rounded border px-3"
                  value={field.value}
                  required={field.required}
                  aria-invalid={invalid ? 'true' : undefined}
                  placeholder={
                    field.editor === 'page'
                      ? t('template.gallery.editor.page')
                      : field.editor === 'person'
                        ? t('template.gallery.editor.person')
                        : undefined
                  }
                  onChange={(event) => onFieldChange?.(field.name, event.target.value)}
                />
                {invalid ? (
                  <span className="mt-1 block text-xs text-rose-600">
                    {t('template.gallery.field-missing', { label: field.label })}
                  </span>
                ) : null}
              </label>
            )
          })}
          <div className="flex flex-wrap gap-2">
            <button
              type="submit"
              disabled={!formComplete(form.fields)}
              className="min-h-11 rounded border px-3 text-sm"
            >
              {t('template.gallery.create')}
            </button>
            <button
              type="button"
              className="min-h-11 rounded border px-3 text-sm"
              onClick={() => onReset?.()}
            >
              {t('template.gallery.reset')}
            </button>
            <button
              type="button"
              className="min-h-11 rounded border px-3 text-sm"
              onClick={() => onCloseForm?.()}
            >
              {t('template.gallery.cancel')}
            </button>
          </div>
        </form>
      ) : null}
      <div className="rounded border p-3" data-testid="template-save-from-page">
        <h3 className="text-sm font-medium">{t('template.gallery.save-title')}</h3>
        <label className="mt-1 block text-sm">
          <span>{t('template.gallery.save-name')}</span>
          <input
            type="text"
            className="mt-1 min-h-11 w-full rounded border px-3"
            value={saveName}
            onChange={(event) => onSaveNameChange?.(event.target.value)}
          />
        </label>
        <button
          type="button"
          disabled={saveName.trim().length === 0}
          className="mt-2 min-h-11 rounded border px-3 text-sm"
          onClick={() => onSaveFromPage?.()}
        >
          {t('template.gallery.save')}
        </button>
      </div>
      {notice ? (
        <p role="status" className="text-sm" data-testid="template-gallery-notice">
          {notice}
        </p>
      ) : null}
    </section>
  )
}

type TemplateRecord = GalleryTemplate

const REMEMBERED_PREFIX = 'lh.template.values.'

function readRemembered(templateId: string): Record<string, string> {
  try {
    const raw = window.localStorage.getItem(`${REMEMBERED_PREFIX}${templateId}`)
    if (!raw) return {}
    const parsed = JSON.parse(raw) as Record<string, unknown>
    const out: Record<string, string> = {}
    for (const [name, value] of Object.entries(parsed)) {
      if (typeof value === 'string') out[name] = value
    }
    return out
  } catch {
    return {}
  }
}

function writeRemembered(templateId: string, values: Record<string, string>): void {
  try {
    window.localStorage.setItem(`${REMEMBERED_PREFIX}${templateId}`, JSON.stringify(values))
  } catch {
    // A full or blocked storage only costs the remembered values, so the create still stands.
  }
}

/**
 * The gallery as the page mounts it: load the workspace's templates, filter with the pure search,
 * ask for the variables a template declares, and create the page from the filled values. The last
 * values used per template are remembered on this device, and a reset forgets them.
 */
export function TemplateGalleryPanel({
  workspaceId = '',
  pageId = '',
  onCreatedPage,
  t,
}: {
  workspaceId?: string
  pageId?: string
  onCreatedPage?: (pageId: string) => void
  t?: Translate
}) {
  const translate = t ?? t0
  const [templates, setTemplates] = useState<TemplateRecord[]>([])
  const [query, setQuery] = useState('')
  const [category, setCategory] = useState('')
  const [form, setForm] = useState<TemplateFormState | null>(null)
  const [saveName, setSaveName] = useState('')
  const [notice, setNotice] = useState<string | null>(null)
  const [error, setError] = useState<string | null>(null)

  const load = useCallback(async () => {
    if (!workspaceId) return
    try {
      const body = await apiGet<{ templates: TemplateRecord[] }>(
        `/api/templates?workspaceId=${encodeURIComponent(workspaceId)}`,
      )
      setTemplates(body.templates)
    } catch {
      setError(translate('template.gallery.failed-load'))
    }
  }, [workspaceId, translate])

  useEffect(() => {
    void load()
  }, [load])

  const cards = useMemo(
    () => searchTemplates(templates, { query, category }),
    [templates, query, category],
  )
  const counts = useMemo(() => categoryCounts(templates), [templates])

  const use = (id: string) => {
    const template = templates.find((item) => item.id === id)
    if (!template) return
    const variables = templateFormVariables(template.body, template.variables ?? [])
    setForm({
      templateId: id,
      title: template.title,
      fields: variableFields(variables, readRemembered(id)),
    })
    setNotice(null)
  }

  const create = async () => {
    if (!form) return
    try {
      const body = await apiSend<{ page: { id: string } }>(
        `/api/templates?workspaceId=${encodeURIComponent(workspaceId)}`,
        'POST',
        { action: 'create-page', templateId: form.templateId, values: formValues(form.fields) },
      )
      writeRemembered(form.templateId, formValues(form.fields))
      setNotice(translate('template.gallery.created', { title: form.title }))
      setForm(null)
      onCreatedPage?.(body.page.id)
    } catch (failure) {
      const named = serverMessage(failure)
      setError(
        named ? translate(named.key, named.params) : translate('template.gallery.failed-use'),
      )
    }
  }

  const saveFromPage = async () => {
    if (!pageId || saveName.trim().length === 0) return
    try {
      await apiSend(`/api/templates?workspaceId=${encodeURIComponent(workspaceId)}`, 'POST', {
        action: 'save-from-page',
        pageId,
        title: saveName.trim(),
      })
      setNotice(translate('template.gallery.saved', { title: saveName.trim() }))
      setSaveName('')
      await load()
    } catch (failure) {
      const named = serverMessage(failure)
      setError(
        named ? translate(named.key, named.params) : translate('template.gallery.failed-save'),
      )
    }
  }

  const remove = async (id: string) => {
    try {
      await apiSend(
        `/api/templates?workspaceId=${encodeURIComponent(workspaceId)}&id=${encodeURIComponent(id)}`,
        'DELETE',
      )
      setNotice(translate('template.gallery.deleted'))
      if (form?.templateId === id) setForm(null)
      await load()
    } catch {
      setError(translate('template.gallery.failed-delete'))
    }
  }

  return (
    <TemplateGalleryView
      cards={cards}
      counts={counts}
      category={category}
      query={query}
      form={form}
      saveName={saveName}
      notice={notice}
      error={error}
      onQueryChange={setQuery}
      onCategoryChange={setCategory}
      onUse={use}
      onDelete={(id) => void remove(id)}
      onCloseForm={() => setForm(null)}
      onFieldChange={(name, value) =>
        setForm((current) =>
          current
            ? {
                ...current,
                fields: current.fields.map((field) =>
                  field.name === name ? { ...field, value } : field,
                ),
              }
            : current,
        )
      }
      onCreate={() => void create()}
      onReset={() => {
        if (!form) return
        const template = templates.find((item) => item.id === form.templateId)
        setForm({
          ...form,
          fields: variableFields(
            templateFormVariables(template?.body ?? '', template?.variables ?? []),
            {},
          ),
        })
      }}
      onSaveNameChange={setSaveName}
      onSaveFromPage={() => void saveFromPage()}
      t={t}
    />
  )
}
