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
import { formStateLabel, publicLink } from '@/lib/form-owner'
import { Badge, SelectField, Tabs } from '@/ui'
import type { FormListSort } from '@learning-hub/core/forms'
import { useAppTranslator } from '@/lib/use-app-translator'
import type { SnapshotProperty } from '@/lib/form-editor'
import './forms-lane-catalogs'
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
import { localizedFailureText } from '@/lib/localized-failure'
import { LocalizedLoadFailure } from '@/components/LocalizedLoadFailure'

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
  /** AMB-951: who may answer once, 'off' | 'account' | 'email'. The list route returns the column
   *  (`listFormsForList` reads the whole row), and the settings panel is handed it below. */
  oneResponsePer: string | null
}

type Tab = 'fields' | 'responses' | 'versions' | 'abuse' | 'settings' | 'embed'
const TABS: Tab[] = ['fields', 'responses', 'versions', 'abuse', 'settings']

/** The database property snapshot the form was built against. */
const propertiesOf = (form: FormSummary): SnapshotProperty[] =>
  ((form.settings.properties as SnapshotProperty[] | undefined) ?? []).filter(Boolean)

export function FormsWorkspace() {
  const { t } = useAppTranslator()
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
  // A failed read is not an empty select. The two reads are tracked apart, each with its own
  // retry, so the reader is told which one failed instead of one shared "something failed".
  const [workspacesError, setWorkspacesError] = useState<unknown>(null)
  const [databasesError, setDatabasesError] = useState<unknown>(null)
  const [attempt, setAttempt] = useState(0)

  useEffect(() => {
    // retry counter: bumping it re-runs this effect
    void attempt
    const wanted = new URLSearchParams(window.location.search)
    if (wanted.get('form')) setFormId(wanted.get('form') ?? '')
    // A notice links here with `?form=<id>&tab=responses`.
    const wantedTab = wanted.get('tab') as Tab | null
    if (wantedTab && TABS.includes(wantedTab)) setTab(wantedTab)
    setWorkspacesError(null)
    apiGet<{ workspaces: { id: string; name: string }[] }>('/api/workspaces')
      .then((r) => {
        setWorkspaces(r.workspaces)
        setScope(r.workspaces[0]?.id ?? '')
      })
      .catch((e) => setWorkspacesError(e))
  }, [attempt])

  useEffect(() => {
    // retry counter: bumping it re-runs this effect
    void attempt
    setDatabases([])
    setDatabaseId('')
    setDatabasesError(null)
    if (!scope) return
    databaseRequest<{ databases: { id: string; title: string }[] }>('databases', scope)
      .then((r) => {
        setDatabases(r.databases)
        setDatabaseId(r.databases[0]?.id ?? '')
      })
      .catch((e) => setDatabasesError(e))
  }, [scope, attempt])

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
      // The failure line is about the last read. A read that landed replaces it,
      // otherwise a transient failure leaves a red sentence over a working list.
      setError('')
      // Searching never moves the selection; only an empty search picks a default.
      if (query.trim() === '') {
        setFormId((cur) => (r.forms.some((f) => f.id === cur) ? cur : (r.forms[0]?.id ?? '')))
      }
    } catch (e) {
      setError(localizedFailureText('load', e, t('s4.el.failure.what.this'), t))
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
      <h1 className="text-2xl font-semibold">{t('s4.el.forms.title')}</h1>
      {error ? (
        <p dir="auto" role="alert" className="text-danger-text">
          {error}
        </p>
      ) : null}
      {workspacesError ? (
        <LocalizedLoadFailure
          error={workspacesError}
          what={t('s4.el.forms.workspace')}
          onRetry={() => setAttempt((n) => n + 1)}
        />
      ) : null}
      {databasesError ? (
        <LocalizedLoadFailure
          error={databasesError}
          what={t('s4.el.forms.database')}
          onRetry={() => setAttempt((n) => n + 1)}
        />
      ) : null}
      <div className="grid gap-3 sm:grid-cols-3">
        <SelectField
          label={t('s4.el.forms.workspace')}
          value={scope}
          onChange={(e) => setScope(e.target.value)}
        >
          {workspaces.map((w) => (
            <option key={w.id} value={w.id}>
              {w.name}
            </option>
          ))}
        </SelectField>
        <SelectField
          label={t('s4.el.forms.database')}
          value={databaseId}
          onChange={(e) => setDatabaseId(e.target.value)}
        >
          {databases.map((d) => (
            <option key={d.id} value={d.id}>
              {d.title}
            </option>
          ))}
        </SelectField>
        <SelectField
          label={t('s4.el.forms.form')}
          value={formId}
          onChange={(e) => setFormId(e.target.value)}
        >
          {forms.map((f) => (
            <option key={f.id} value={f.id}>
              {f.title}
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
        <p>{t('s4.el.forms.empty')}</p>
      ) : (
        <>
          <div className="flex flex-wrap items-center gap-2">
            <h2 className="text-lg font-semibold">{form.title}</h2>
            <Badge tone={form.state === 'published' ? 'success' : 'neutral'}>
              {formStateLabel(form.state)}
            </Badge>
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
            label={t('s4.el.forms.tabsLabel')}
            value={tab}
            onChange={setTab}
            items={[
              { key: 'fields', label: t('s4.el.forms.tab.fields') },
              { key: 'responses', label: t('s4.el.forms.tab.responses') },
              { key: 'versions', label: t('s4.el.forms.tab.versions') },
              { key: 'abuse', label: t('s4.el.forms.tab.abuse') },
              { key: 'settings', label: t('s4.el.forms.tab.settings') },
              { key: 'embed', label: t('s4.el.forms.tab.embed') },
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
                locale={tr.locale}
              />
              <FormFieldsEditor
                key={form.id}
                formId={form.id}
                properties={propertiesOf(form)}
                changed={loadForms}
                publicId={form.publicId}
                locale={tr.locale}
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
                key={
                  form.id +
                  JSON.stringify(form.settings) +
                  String(form.timeLimitMinutes) +
                  String(form.oneResponsePer)
                }
                formId={form.id}
                settings={form.settings}
                timeLimitMinutes={form.timeLimitMinutes}
                oneResponsePer={form.oneResponsePer}
                saved={loadForms}
                locale={tr.locale}
              />
            </>
          ) : null}
          {tab === 'embed' ? <FormEmbedPanel key={form.id} formId={form.id} /> : null}
        </>
      )}
    </div>
  )
}
