'use client'

/**
 * The owner's forms page: pick a workspace and a database, pick one of its
 * forms, then work in five tabs: fields (add, edit, reorder, remove),
 * responses (the inbox), version history (restore, compare), abuse and
 * storage (counts, burst archive, daily cap) and settings (notification mode,
 * file uploads).
 */
import React, { useCallback, useEffect, useRef, useState } from 'react'
import { apiGet } from '@/lib/transport'
import { databaseRequest } from '@/lib/databases-api'
import { publicLink } from '@/lib/form-owner'
import { Badge, SelectField, Tabs } from '@/ui'
import type { FormListSort } from '@learning-hub/core/forms'
import { useAppTranslator } from '@/lib/use-app-translator'
import type { SnapshotProperty } from '@/lib/form-editor'
import { FormAbusePanel } from './FormAbusePanel'
import { FormListSearch } from './FormListSearch'
import { FormPublishBar } from './FormPublishBar'
import { FormFieldsEditor } from './FormFieldsEditor'
import { FormOpeningPanel } from './FormOpeningPanel'
import { FormWelcomePanel } from './FormWelcomePanel'
import { FormResponses } from './FormResponses'
import { FormSettingsPanel } from './FormSettingsPanel'
import { FormEmbedPanel } from './FormEmbedPanel'
import { FormVersions } from './FormVersions'

interface FormSummary {
  id: string
  title: string
  state: string
  ownerId: string
  publicId: string | null
  /** SOP-001: the scheduled opening moment and the zone it was set in. */
  opensAt: string | null
  opensAtTz: string | null
  settings: Record<string, unknown>
  /** TMF-001: the stated window in minutes, null when the form is untimed. */
  timeLimitMinutes: number | null
}

type Tab = 'fields' | 'responses' | 'versions' | 'abuse' | 'settings' | 'embed'
const TABS: Tab[] = ['fields', 'responses', 'versions', 'abuse', 'settings']

/** The database property snapshot the form was built against. */
const propertiesOf = (form: FormSummary): SnapshotProperty[] =>
  ((form.settings.properties as SnapshotProperty[] | undefined) ?? []).filter(Boolean)

export function FormsWorkspace() {
  const [workspaces, setWorkspaces] = useState<{ id: string; name: string }[]>([])
  const [scope, setScope] = useState('')
  const [databases, setDatabases] = useState<{ id: string; title: string }[]>([])
  const [databaseId, setDatabaseId] = useState('')
  const [forms, setForms] = useState<FormSummary[]>([])
  const [total, setTotal] = useState(0)
  const [query, setQuery] = useState('')
  const [sort, setSort] = useState<FormListSort>('activity')
  // The open form stays open when a search filters it out of the list (FLS-001 rule 3).
  const openForm = useRef<FormSummary | null>(null)
  const tr = useAppTranslator()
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

  const loadForms = useCallback(async () => {
    if (!databaseId) {
      setForms([])
      return
    }
    try {
      const r = await apiGet<{ forms: FormSummary[]; total?: number }>(
        `/api/forms?databaseId=${encodeURIComponent(databaseId)}&q=${encodeURIComponent(query.trim())}&sort=${sort}`,
      )
      setForms(r.forms)
      setTotal(r.total ?? r.forms.length)
      // Searching never moves the selection; only an empty search picks a default.
      if (query.trim() === '') {
        setFormId((cur) => (r.forms.some((f) => f.id === cur) ? cur : (r.forms[0]?.id ?? '')))
      }
    } catch (e) {
      setError(e instanceof Error ? e.message : 'The forms could not be loaded')
    }
  }, [databaseId, query, sort])
  useEffect(() => {
    // A typed query waits for a pause; a changed database or sort loads at once.
    const timer = window.setTimeout(() => void loadForms(), query === '' ? 0 : 200)
    return () => window.clearTimeout(timer)
  }, [loadForms, query])

  const listed = forms.find((f) => f.id === formId)
  if (listed) openForm.current = listed
  else if (openForm.current && openForm.current.id !== formId) openForm.current = null
  const form = listed ?? openForm.current ?? undefined
  return (
    <div className="space-y-4">
      <h1 className="text-2xl font-semibold">Forms</h1>
      {error ? (
        <p role="alert" className="text-danger-text">
          {error}
        </p>
      ) : null}
      <div className="grid gap-3 sm:grid-cols-2">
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
      {databaseId ? (
        <FormListSearch
          t={tr.t}
          locale={tr.locale}
          forms={forms}
          total={total}
          query={query}
          sort={sort}
          selectedId={formId || null}
          onQuery={setQuery}
          onSort={setSort}
          onSelect={setFormId}
        />
      ) : null}
      {!form ? (
        total === 0 ? (
          <p>No forms on this database yet.</p>
        ) : null
      ) : (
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
          <FormPublishBar
            formId={form.id}
            state={form.state}
            opensAt={form.opensAt ?? null}
            ownerId={form.ownerId}
            settings={form.settings}
            changed={loadForms}
          />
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
              { key: 'embed', label: 'Embed' },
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
                publicId={form.publicId}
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
            <>
              <FormOpeningPanel
                key={`opening-${form.id}`}
                formId={form.id}
                opensAt={form.opensAt}
                opensAtTz={form.opensAtTz}
                timezone={(form.settings.timezone as string | undefined) ?? null}
                saved={loadForms}
              />
              <FormSettingsPanel
                key={form.id + JSON.stringify(form.settings) + String(form.timeLimitMinutes)}
                formId={form.id}
                settings={form.settings}
                timeLimitMinutes={form.timeLimitMinutes}
                saved={loadForms}
              />
            </>
          ) : null}
          {tab === 'embed' ? <FormEmbedPanel key={form.id} formId={form.id} /> : null}
        </>
      )}
    </div>
  )
}
