'use client'
import React, { useCallback, useEffect, useMemo, useState } from 'react'
import { apiGet, apiSend } from '@/lib/transport'
import { titleFromTemplate, type NewPageSettings } from '@learning-hub/core/pages/new-page'
import type { Translate } from './SuggestionPanel'
import './pages-lane-catalogs'

const FALLBACK: Record<string, string> = {
  'pages.new.settings.title': 'New pages',
  'pages.new.settings.parent': 'Where new pages go',
  'pages.new.settings.inbox': 'Inbox, or the workspace root',
  'pages.new.settings.title-template': 'Title template',
  'pages.new.settings.tokens':
    'Tokens: {{date}}, {{date:YYYY-MM-DD}}, {{time}}, {{counter}}. Anything else stays as written.',
  'pages.new.settings.preview': 'A new page will be called {title}',
  'pages.new.settings.default-template': 'Start from a template',
  'pages.new.settings.none': 'No template',
  'pages.new.settings.autofocus': 'Select the title when the page opens',
  'pages.new.settings.cards': 'Create cards from the default template automatically',
  'pages.new.settings.save': 'Save',
  'pages.new.settings.saved': 'Saved.',
  'pages.new.settings.failed': 'The settings did not save.',
  'pages.new.settings.failed-load': 'The new page settings could not be loaded.',
  'pages.new.settings.untitled': 'Untitled',
}

const t0: Translate = (key, params) => {
  const text = FALLBACK[key] ?? key
  if (!params) return text
  return Object.entries(params).reduce(
    (acc, [name, value]) => acc.replace(`{${name}}`, String(value)),
    text,
  )
}

export interface NewPageSettingsViewProps {
  settings: NewPageSettings
  parents?: { id: string; title: string; parentId: string | null }[]
  templates?: { id: string; title: string }[]
  /** The title a new page would get right now, so the template can be read before saving. */
  preview?: string
  notice?: string | null
  error?: string | null
  onChange?: (patch: Partial<NewPageSettings>) => void
  onSave?: () => void
  t?: Translate
}

/**
 * The new page rules section (spec 04 PGS-122 rule 1 and 2, PGS-870): where a page goes, the title
 * template with its token help, the default template, the automatic cards answer and the title
 * focus. The preview line shows the title the current template would produce, so nobody has to save
 * a template to find out.
 */
export function NewPageSettingsView({
  settings,
  parents = [],
  templates = [],
  preview = '',
  notice = null,
  error = null,
  onChange,
  onSave,
  t = t0,
}: NewPageSettingsViewProps) {
  return (
    <section className="mt-6 space-y-3" data-testid="new-page-settings">
      <h2 className="font-medium">{t('pages.new.settings.title')}</h2>
      {error ? (
        <p
          dir="auto"
          role="alert"
          className="text-sm text-danger-text"
          data-testid="new-page-settings-error"
        >
          {error}
        </p>
      ) : null}
      <label className="block text-sm">
        <span>{t('pages.new.settings.parent')}</span>
        <select
          className="mt-1 min-h-11 w-full rounded border px-3"
          value={settings.defaultParentId ?? ''}
          onChange={(event) => onChange?.({ defaultParentId: event.target.value || null })}
          data-testid="new-page-settings-parent"
        >
          <option value="">{t('pages.new.settings.inbox')}</option>
          {parents.map((parent) => (
            <option key={parent.id} value={parent.id}>
              {parent.title}
            </option>
          ))}
        </select>
      </label>
      <label className="block text-sm">
        <span>{t('pages.new.settings.title-template')}</span>
        <input
          type="text"
          className="mt-1 min-h-11 w-full rounded border px-3"
          value={settings.titleTemplate}
          onChange={(event) => onChange?.({ titleTemplate: event.target.value })}
          data-testid="new-page-settings-template"
        />
        <span className="mt-1 block text-xs opacity-70">
          {t('pages.new.settings.tokens', { open: '{', close: '}' })}
        </span>
      </label>
      {preview.length > 0 ? (
        <p role="status" className="text-sm" data-testid="new-page-settings-preview">
          {t('pages.new.settings.preview', { title: preview })}
        </p>
      ) : null}
      <label className="block text-sm">
        <span>{t('pages.new.settings.default-template')}</span>
        <select
          className="mt-1 min-h-11 w-full rounded border px-3"
          value={settings.defaultTemplateId ?? ''}
          onChange={(event) => onChange?.({ defaultTemplateId: event.target.value || null })}
        >
          <option value="">{t('pages.new.settings.none')}</option>
          {templates.map((template) => (
            <option key={template.id} value={template.id}>
              {template.title}
            </option>
          ))}
        </select>
      </label>
      <label className="flex items-center gap-2 text-sm py-0.5 [@media(pointer:coarse)]:min-h-11">
        <input
          type="checkbox"
          className="size-5"
          checked={settings.autofocusTitle}
          onChange={(event) => onChange?.({ autofocusTitle: event.target.checked })}
        />
        <span>{t('pages.new.settings.autofocus')}</span>
      </label>
      <label className="flex items-center gap-2 text-sm py-0.5 [@media(pointer:coarse)]:min-h-11">
        <input
          type="checkbox"
          className="size-5"
          checked={settings.autoCards === true}
          onChange={(event) => onChange?.({ autoCards: event.target.checked })}
        />
        <span>{t('pages.new.settings.cards')}</span>
      </label>
      <div className="flex flex-wrap gap-2">
        <button
          type="button"
          className="min-h-11 rounded border px-3 text-sm"
          onClick={() => onSave?.()}
        >
          {t('pages.new.settings.save')}
        </button>
      </div>
      {notice ? (
        <p role="status" className="text-sm" data-testid="new-page-settings-notice">
          {notice}
        </p>
      ) : null}
    </section>
  )
}

/** The section as the page mounts it: load the rules, edit them, and save only what changed. */
export function NewPageSettingsPanel({
  workspaceId = '',
  t,
}: {
  workspaceId?: string
  t?: Translate
}) {
  const translate = t ?? t0
  const [settings, setSettings] = useState<NewPageSettings | null>(null)
  const [parents, setParents] = useState<{ id: string; title: string; parentId: string | null }[]>(
    [],
  )
  const [templates, setTemplates] = useState<{ id: string; title: string }[]>([])
  const [notice, setNotice] = useState<string | null>(null)
  const [error, setError] = useState<string | null>(null)

  const load = useCallback(async () => {
    if (!workspaceId) return
    try {
      const body = await apiGet<{
        settings: NewPageSettings
        parents: { id: string; title: string; parentId: string | null }[]
        templates: { id: string; title: string }[]
      }>(`/api/pages/new-settings?workspaceId=${encodeURIComponent(workspaceId)}`)
      setSettings(body.settings)
      setParents(body.parents)
      setTemplates(body.templates)
    } catch {
      setError(translate('pages.new.settings.failed-load'))
    }
  }, [workspaceId, translate])

  useEffect(() => {
    void load()
  }, [load])

  const preview = useMemo(() => {
    if (!settings) return ''
    const locale = typeof navigator === 'undefined' ? 'en' : navigator.language
    return titleFromTemplate(settings.titleTemplate, {
      now: Date.now(),
      locale,
      untitled: translate('pages.new.settings.untitled'),
    })
  }, [settings, translate])

  const save = async () => {
    if (!settings) return
    try {
      const body = await apiSend<{ settings: NewPageSettings }>(
        `/api/pages/new-settings?workspaceId=${encodeURIComponent(workspaceId)}`,
        'PUT',
        {
          defaultParentId: settings.defaultParentId,
          titleTemplate: settings.titleTemplate,
          defaultTemplateId: settings.defaultTemplateId,
          autofocusTitle: settings.autofocusTitle,
          autoCards: settings.autoCards,
        },
      )
      setSettings(body.settings)
      setNotice(translate('pages.new.settings.saved'))
    } catch {
      setError(translate('pages.new.settings.failed'))
    }
  }

  if (!settings) {
    return error ? (
      <p dir="auto" role="alert" className="mt-6 text-sm text-danger-text">
        {error}
      </p>
    ) : null
  }
  return (
    <NewPageSettingsView
      settings={settings}
      parents={parents}
      templates={templates}
      preview={preview}
      notice={notice}
      error={error}
      onChange={(patch) => setSettings((current) => (current ? { ...current, ...patch } : current))}
      onSave={() => void save()}
      t={t}
    />
  )
}
