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
import { starterValues } from '@learning-hub/core/templates/builtins/index'
import type { Translate } from './SuggestionPanel'
import './pages-lane-catalogs'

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
  'template.pack.title': 'Import a pack',
  'template.pack.file': 'Pack file',
  'template.pack.summary': '{name}, {count} templates, {size}',
  'template.pack.no-license': 'No license stated, so its terms are unknown.',
  'template.pack.problems': 'This pack was refused',
  'template.pack.import': 'Import pack',
  'template.pack.undo': 'Undo the import',
  'template.pack.export': 'Export as a pack',
  'template.pack.exported': 'Saved {file}.',
  'template.pack.failed': 'The pack was not imported.',
  'template.pack.failed-read': 'That file could not be read.',
  'template.pack.failed-export': 'The pack was not exported.',
  'template.pack.copy': 'copy',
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

/** A pack as the import preview describes it: names, counts and problems, never a body. */
export interface PackPreview {
  fingerprint: string
  pack: {
    name: string
    author: string | null
    license: string | null
    formatVersion: number
    templates: number
  } | null
  templates: { title: string; category: string; copy: boolean; variables: string[] }[]
  assets: string[]
  problems: { code: string; entry: string | null; detail: string }[]
  warnings: { code: string; detail: string }[]
  bytes: number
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
  pack?: PackPreview | null
  packReport?: string | null
  canUndoPack?: boolean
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
  onPackFile?: (file: File) => void
  onImportPack?: () => void
  onUndoPack?: () => void
  onExportPack?: () => void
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
  pack = null,
  packReport = null,
  canUndoPack = false,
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
  onPackFile,
  onImportPack,
  onUndoPack,
  onExportPack,
  t = t0,
}: TemplateGalleryViewProps) {
  const chips = ['', ...templateCategoryKeys()]
  const missing = form ? emptyRequiredFields(form.fields) : []
  const rows = chunks(cards, Math.max(1, columns))

  return (
    <section className="mt-6 space-y-3" data-testid="template-gallery">
      <h2 className="font-medium">{t('template.gallery.title')}</h2>
      {error ? (
        <p
          dir="auto"
          role="alert"
          className="text-sm text-danger-text"
          data-testid="template-gallery-error"
        >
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
                      <p className="mt-1 text-xs text-status-warning-text">
                        {t('template.gallery.disabled', { reason: card.disabledReason })}
                      </p>
                    ) : null}
                    {card.builtIn ? null : (
                      <button
                        type="button"
                        className="mt-1 min-h-11 rounded border px-3 text-xs"
                        onClick={() => onDelete?.(card.id)}
                      >
                        {t('template.gallery.delete')}
                      </button>
                    )}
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
                    <span aria-hidden="true" className="text-danger-text">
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
                  <span className="mt-1 block text-xs text-danger-text">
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
      <div className="rounded border p-3" data-testid="template-pack">
        <h3 className="text-sm font-medium">{t('template.pack.title')}</h3>
        <label className="mt-1 block text-sm">
          <span>{t('template.pack.file')}</span>
          <input
            type="file"
            accept=".zip,application/zip"
            className="mt-1 block text-sm"
            onChange={(event) => {
              const file = event.target.files?.[0]
              if (file) onPackFile?.(file)
            }}
          />
        </label>
        {pack ? (
          <>
            {pack.pack ? (
              <p className="mt-2 text-sm" data-testid="template-pack-summary">
                {t('template.pack.summary', {
                  name: pack.pack.name,
                  count: pack.pack.templates,
                  size: pack.bytes,
                })}
                {pack.pack.license === null ? ` ${t('template.pack.no-license')}` : ''}
              </p>
            ) : null}
            {pack.problems.length > 0 ? (
              <div role="alert" className="mt-2 text-sm text-danger-text">
                <p>{t('template.pack.problems')}</p>
                <ul className="list-disc ps-5">
                  {pack.problems.map((problem) => (
                    <li key={`${problem.code}-${problem.entry ?? ''}`}>{problem.detail}</li>
                  ))}
                </ul>
              </div>
            ) : (
              <ul className="mt-2 text-xs">
                {pack.templates.map((template) => (
                  <li key={template.title}>
                    {template.title}
                    {template.copy ? ` (${t('template.pack.copy')})` : ''}
                    {template.variables.length > 0 ? ` - ${template.variables.join(', ')}` : ''}
                  </li>
                ))}
              </ul>
            )}
            {pack.warnings.map((warning) => (
              <p key={warning.code} className="mt-1 text-xs text-status-warning-text">
                {warning.detail}
              </p>
            ))}
          </>
        ) : null}
        <div className="mt-2 flex flex-wrap gap-2">
          <button
            type="button"
            disabled={!pack || pack.problems.length > 0 || pack.pack === null}
            className="min-h-11 rounded border px-3 text-sm"
            onClick={() => onImportPack?.()}
          >
            {t('template.pack.import')}
          </button>
          <button
            type="button"
            disabled={!canUndoPack}
            className="min-h-11 rounded border px-3 text-sm"
            onClick={() => onUndoPack?.()}
          >
            {t('template.pack.undo')}
          </button>
          <button
            type="button"
            className="min-h-11 rounded border px-3 text-sm"
            onClick={() => onExportPack?.()}
          >
            {t('template.pack.export')}
          </button>
        </div>
        {packReport ? (
          <pre className="mt-2 whitespace-pre-wrap text-xs" data-testid="template-pack-report">
            {packReport}
          </pre>
        ) : null}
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

/** Bytes as base64, in chunks so a large pack does not blow the argument list. */
function bytesToBase64(bytes: Uint8Array): string {
  let binary = ''
  const chunk = 0x8000
  for (let at = 0; at < bytes.length; at += chunk) {
    binary += String.fromCharCode(...bytes.subarray(at, at + chunk))
  }
  return btoa(binary)
}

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
  const [pack, setPack] = useState<PackPreview | null>(null)
  const [packBase64, setPackBase64] = useState('')
  const [packReport, setPackReport] = useState<string | null>(null)
  const [importId, setImportId] = useState('')

  const load = useCallback(
    async (options?: { quiet?: boolean }): Promise<boolean> => {
      if (!workspaceId) return true
      try {
        const body = await apiGet<{ templates: TemplateRecord[] }>(
          `/api/templates?workspaceId=${encodeURIComponent(workspaceId)}`,
        )
        setTemplates(body.templates)
        return true
      } catch {
        if (!options?.quiet) setError(translate('template.gallery.failed-load'))
        return false
      }
    },
    [workspaceId, translate],
  )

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
    // A starter's date is today unless the learner changes it, so a dated review log arrives dated
    // rather than with an empty placeholder in it.
    const remembered = readRemembered(id)
    const values = template.builtIn
      ? { ...remembered, ...starterValues(variables, Date.now()) }
      : remembered
    setForm({ templateId: id, title: template.title, fields: variableFields(variables, values) })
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
      const saved = translate('template.gallery.saved', { title: saveName.trim() })
      setNotice(
        (await load({ quiet: true })) ? saved : `${saved} ${translate('common.refresh-failed')}`,
      )
      setSaveName('')
    } catch (failure) {
      const named = serverMessage(failure)
      setError(
        named ? translate(named.key, named.params) : translate('template.gallery.failed-save'),
      )
    }
  }

  const choosePack = async (file: File) => {
    setPackReport(null)
    setImportId('')
    try {
      const bytes = new Uint8Array(await file.arrayBuffer())
      const base64 = bytesToBase64(bytes)
      setPackBase64(base64)
      const body = await apiSend<{ preview: PackPreview }>(
        `/api/templates/pack/import?workspaceId=${encodeURIComponent(workspaceId)}`,
        'POST',
        { packBase64: base64 },
      )
      setPack(body.preview)
    } catch {
      setPack(null)
      setError(translate('template.pack.failed-read'))
    }
  }

  const importPack = async () => {
    if (!pack) return
    try {
      const body = await apiSend<{ importId: string; report: string }>(
        `/api/templates/pack/import?workspaceId=${encodeURIComponent(workspaceId)}`,
        'POST',
        { packBase64, fingerprint: pack.fingerprint },
      )
      setImportId(body.importId)
      setPackReport(body.report)
      setPack(null)
      setPackBase64('')
      await load()
    } catch (failure) {
      const named = serverMessage(failure)
      setError(named ? translate(named.key, named.params) : translate('template.pack.failed'))
    }
  }

  const undoPack = async () => {
    if (!importId) return
    try {
      await apiSend(
        `/api/templates/pack/import?workspaceId=${encodeURIComponent(
          workspaceId,
        )}&importId=${encodeURIComponent(importId)}`,
        'DELETE',
      )
      setImportId('')
      setPackReport(null)
      const removed = translate('template.gallery.deleted')
      setNotice(
        (await load({ quiet: true }))
          ? removed
          : `${removed} ${translate('common.refresh-failed')}`,
      )
    } catch {
      setError(translate('template.pack.failed'))
    }
  }

  const exportPack = async () => {
    try {
      const body = await apiGet<{ file: string; packBase64: string }>(
        `/api/templates/pack/export?workspaceId=${encodeURIComponent(workspaceId)}`,
      )
      const binary = atob(body.packBase64)
      const bytes = new Uint8Array(binary.length)
      for (let i = 0; i < binary.length; i += 1) bytes[i] = binary.charCodeAt(i)
      const url = URL.createObjectURL(new Blob([bytes], { type: 'application/zip' }))
      const anchor = document.createElement('a')
      anchor.href = url
      anchor.download = body.file
      anchor.click()
      URL.revokeObjectURL(url)
      setNotice(translate('template.pack.exported', { file: body.file }))
    } catch {
      setError(translate('template.pack.failed-export'))
    }
  }

  const remove = async (id: string) => {
    try {
      await apiSend(
        `/api/templates?workspaceId=${encodeURIComponent(workspaceId)}&id=${encodeURIComponent(id)}`,
        'DELETE',
      )
      const removed = translate('template.gallery.deleted')
      setNotice(
        (await load({ quiet: true }))
          ? removed
          : `${removed} ${translate('common.refresh-failed')}`,
      )
      if (form?.templateId === id) setForm(null)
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
      pack={pack}
      packReport={packReport}
      canUndoPack={importId.length > 0}
      onPackFile={(file) => void choosePack(file)}
      onImportPack={() => void importPack()}
      onUndoPack={() => void undoPack()}
      onExportPack={() => void exportPack()}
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
