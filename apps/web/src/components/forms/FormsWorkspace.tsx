'use client'

/**
 * The owner's forms page: pick a workspace and a database, pick one of its
 * forms, then work in five tabs: fields (add, edit, reorder, remove),
 * responses (the inbox), version history (restore, compare), abuse and
 * storage (counts, burst archive, daily cap) and settings (notification mode,
 * file uploads).
 */
import React, { useCallback, useEffect, useMemo, useState } from 'react'
import { createTranslator } from '@learning-hub/core/i18n/index'
import { DEFAULT_FORM_LIST_SORT, type FormListSort } from '@learning-hub/core/forms'
import { apiGet } from '@/lib/transport'
import { databaseRequest } from '@/lib/databases-api'
import { publicLink } from '@/lib/form-owner'
import { Badge, SelectField, Tabs } from '@/ui'
import type { SnapshotProperty } from '@/lib/form-editor'
import { FormAbusePanel } from './FormAbusePanel'
import { FormFieldsEditor } from './FormFieldsEditor'
import { FormListSearch, type FormListRowView } from './FormListSearch'
import { FormWelcomePanel } from './FormWelcomePanel'
import { FormResponses } from './FormResponses'
import { FormSettingsPanel } from './FormSettingsPanel'
import { FormVersions } from './FormVersions'

/** The list row as the server returns it (FLS-001): the form, plus the page it
 * lives on, when it last moved and how many real responses it holds. */
interface FormSummary extends FormListRowView {
  ownerId: string
  publicId: string | null
  settings: Record<string, unknown>
}

type Tab = 'fields' | 'responses' | 'versions' | 'abuse' | 'settings'
const TABS: Tab[] = ['fields', 'responses', 'versions', 'abuse', 'settings']

/** The database property snapshot the form was built against. */
const propertiesOf = (form: FormSummary): SnapshotProperty[] =>
  ((form.settings.properties as SnapshotProperty[] | undefined) ?? []).filter(Boolean)

export function FormsWorkspace({ locale = 'en' }: { locale?: string }) {
  // The list's words come from the lane catalog; English until the workspace
  // hands the reader's language in.
  const tr = useMemo(() => createTranslator(locale), [locale])
  const [workspaces, setWorkspaces] = useState<{ id: string; name: string }[]>([])
  const [scope, setScope] = useState('')
  const [databases, setDatabases] = useState<{ id: string; title: string }[]>([])
  const [databaseId, setDatabaseId] = useState('')
  const [forms, setForms] = useState<FormSummary[]>([])
  const [formTotal, setFormTotal] = useState(0)
  // The box and the sort are the list's own state: they survive picking a
  // form, because a member hunting a form should not lose the hunt by opening
  // the one they found.
  const [query, setQuery] = useState('')
  const [typedQuery, setTypedQuery] = useState('')
  const [sort, setSort] = useState<FormListSort>(DEFAULT_FORM_LIST_SORT)
  const [formId, setFormId] = useState('')
  const [tab, setTab] = useState<Tab>('fields')
  const [error, setError] = useState('')

  useEffect(() => {
    const wanted = new URLSearchParams(window.location.search)
    if (wanted.get('form')) setFormId(wanted.get('form') ?? '')
    // A notice links here with `?form=<id>&tab=responses`.
    const wantedTab = wanted.get('tab') as Tab | null
    if (wantedTab && TABS.includes(wantedTab)) setTab(wantedTab)
    apiGet<{ workspaces: { id: string; name: string }[] }>('/api/workspaces')
      .then((r) => {
        setWorkspaces(r.workspaces)
        setScope(r.workspaces[0]?.id ?? '')
      })
      .catch((e) => setError(e.message))
  }, [])

  useEffect(() => {
    setDatabases([])
    setDatabaseId('')
    if (!scope) return
    databaseRequest<{ databases: { id: string; title: string }[] }>('databases', scope)
      .then((r) => {
        setDatabases(r.databases)
        setDatabaseId(r.databases[0]?.id ?? '')
      })
      .catch((e) => setError(e.message))
  }, [scope])

  // One request per pause: the corpus is bounded by a workspace, so the box
  // can afford to ask the server rather than filter a stale copy, but it never
  // asks once per keystroke (rule 7).
  useEffect(() => {
    const timer = setTimeout(() => setQuery(typedQuery), 250)
    return () => clearTimeout(timer)
  }, [typedQuery])

  const loadForms = useCallback(async () => {
    if (!databaseId) {
      setForms([])
      setFormTotal(0)
      return
    }
    try {
      const params = new URLSearchParams({ databaseId, sort })
      if (query.trim()) params.set('q', query.trim())
      const r = await apiGet<{ forms: FormSummary[]; total: number }>(`/api/forms?${params}`)
      setForms(r.forms)
      setFormTotal(r.total)
      setFormId((cur) => (r.forms.some((f) => f.id === cur) ? cur : (r.forms[0]?.id ?? '')))
    } catch (e) {
      setError(e instanceof Error ? e.message : 'The forms could not be loaded')
    }
  }, [databaseId, query, sort])
  useEffect(() => {
    void loadForms()
  }, [loadForms])

  const form = forms.find((f) => f.id === formId)
  return (
    <div className="space-y-4">
      <h1 className="text-2xl font-semibold">Forms</h1>
      {error ? (
        <p role="alert" className="text-danger-text">
          {error}
        </p>
      ) : null}
      <div className="grid gap-3 sm:grid-cols-3">
        <SelectField label="Workspace" value={scope} onChange={(e) => setScope(e.target.value)}>
          {workspaces.map((w) => (
            <option key={w.id} value={w.id}>
              {w.name}
            </option>
          ))}
        </SelectField>
        <SelectField
          label="Database"
          value={databaseId}
          onChange={(e) => setDatabaseId(e.target.value)}
        >
          {databases.map((d) => (
            <option key={d.id} value={d.id}>
              {d.title}
            </option>
          ))}
        </SelectField>
      </div>
      <FormListSearch
        t={tr.t}
        locale={locale}
        forms={forms}
        total={formTotal}
        query={typedQuery}
        sort={sort}
        selectedId={formId}
        onQuery={setTypedQuery}
        onSort={setSort}
        onSelect={setFormId}
      />
      {!form ? null : (
        <>
          <div className="flex flex-wrap items-center gap-2">
            <h2 className="text-lg font-semibold">{form.title}</h2>
            <Badge tone={form.state === 'published' ? 'success' : 'neutral'}>{form.state}</Badge>
            {form.publicId ? (
              <span className="text-sm break-all" dir="ltr">
                {publicLink(window.location.origin, form.publicId)}
              </span>
            ) : null}
          </div>
          <Tabs<Tab>
            label="Form tools"
            value={tab}
            onChange={setTab}
            items={[
              { key: 'fields', label: 'Fields' },
              { key: 'responses', label: 'Responses' },
              { key: 'versions', label: 'Versions' },
              { key: 'abuse', label: 'Abuse and storage' },
              { key: 'settings', label: 'Settings' },
            ]}
          />
          {tab === 'fields' ? (
            <>
              {/* WSC-001: the screen in front of the questions, above the list
                  and marked as a screen rather than a question. */}
              <FormWelcomePanel
                key={form.id + JSON.stringify(form.settings.welcome ?? null)}
                formId={form.id}
                settings={form.settings}
                saved={loadForms}
              />
              <FormFieldsEditor
                key={form.id}
                formId={form.id}
                properties={propertiesOf(form)}
                changed={loadForms}
              />
            </>
          ) : null}
          {tab === 'responses' ? (
            <FormResponses key={form.id} formId={form.id} properties={propertiesOf(form)} />
          ) : null}
          {tab === 'versions' ? (
            <FormVersions formId={form.id} ownerId={form.ownerId} changed={loadForms} />
          ) : null}
          {tab === 'abuse' ? <FormAbusePanel formId={form.id} ownerId={form.ownerId} /> : null}
          {tab === 'settings' ? (
            <FormSettingsPanel
              key={form.id + JSON.stringify(form.settings)}
              formId={form.id}
              settings={form.settings}
              saved={loadForms}
            />
          ) : null}
        </>
      )}
    </div>
  )
}
