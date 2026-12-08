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
import { Badge, Callout, LoadingStatus, SelectField } from '@/ui'
import { Tabs } from '@/ui/Tabs'
import { formStateKey, type FormListSort } from '@learning-hub/core/forms'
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
const TABS: Tab[] = ['fields', 'responses', 'versions', 'abuse', 'settings', 'embed']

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
  // A link names a form, not the database it lives in (RLK-001 rule 5). `target` holds where the
  // named form lives until the pickers load it, and `pinnedForm` keeps the list from quietly
  // replacing the named form with whichever one it happens to list first.
  const target = useRef<{ workspaceId: string; databaseId: string } | null>(null)
  const [pinnedForm, setPinnedForm] = useState<string | null>(null)
  // The title the lookup answered with, so the picker can name the pinned form even when the
  // database's list does not return it.
  const [pinnedTitle, setPinnedTitle] = useState<string | null>(null)
  const [formMissing, setFormMissing] = useState<string | null>(null)
  // Before the first answer there is no form yet, and "No forms on this database yet" is a
  // different fact from "still asking". The empty sentence waits for the load to finish, so a
  // slow read is not shown as an empty database.
  const [loading, setLoading] = useState(true)
  // A failed read is not an empty select. The two reads are tracked apart, each with its own
  // retry, so the reader is told which one failed instead of one shared "something failed".
  const [workspacesError, setWorkspacesError] = useState<unknown>(null)
  const [databasesError, setDatabasesError] = useState<unknown>(null)
  const [attempt, setAttempt] = useState(0)

  useEffect(() => {
    // retry counter: bumping it re-runs this effect
    void attempt
    const wanted = new URLSearchParams(window.location.search)
    const wantedForm = wanted.get('form')
    if (wantedForm) {
      setFormId(wantedForm)
      setPinnedForm(wantedForm)
      // Ask where the named form is, and let the pickers below load that place instead of the
      // first workspace and database they happen to list.
      apiGet<{ form: { workspaceId: string; databaseId: string; title?: string } }>(
        `/api/forms/${encodeURIComponent(wantedForm)}`,
      )
        .then(({ form }) => {
          target.current = { workspaceId: form.workspaceId, databaseId: form.databaseId }
          setPinnedTitle(form.title ?? null)
          setScope(form.workspaceId)
          setDatabaseId(form.databaseId)
        })
        // A form that is not there says so, rather than leaving the reader to guess why the
        // link showed them someone else's form or an empty database.
        .catch(() => setFormMissing(wantedForm))
    }
    // A notice links here with `?form=<id>&tab=responses`.
    const wantedTab = wanted.get('tab') as Tab | null
    if (wantedTab && TABS.includes(wantedTab)) setTab(wantedTab)
    setWorkspacesError(null)
    apiGet<{ workspaces: { id: string; name: string }[] }>('/api/workspaces')
      .then((r) => {
        setWorkspaces(r.workspaces)
        setScope(target.current?.workspaceId ?? r.workspaces[0]?.id ?? '')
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
        const wantedDatabase =
          target.current?.workspaceId === scope ? target.current.databaseId : null
        setDatabaseId(wantedDatabase ?? r.databases[0]?.id ?? '')
      })
      .catch((e) => setDatabasesError(e))
  }, [scope, attempt])

  const loadForms = useCallback(async () => {
    if (!databaseId) {
      setForms([])
      setLoading(false)
      return
    }
    setLoading(true)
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
        setFormId((cur) =>
          r.forms.some((f) => f.id === cur) || pinnedForm !== null ? cur : (r.forms[0]?.id ?? ''),
        )
      }
    } catch (e) {
      setError(localizedFailureText('load', e, t('s4.el.failure.what.this'), t))
    } finally {
      setLoading(false)
    }
  }, [databaseId, query, sort, pinnedForm])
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
          onChange={(e) => {
            // The reader taking over the picker ends the link's say. Without this the pin outlives
            // the place it named and the panel keeps showing the linked form under another
            // database's picker.
            target.current = null
            setPinnedForm(null)
            setFormMissing(null)
            setScope(e.target.value)
          }}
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
          onChange={(e) => {
            target.current = null
            setPinnedForm(null)
            setFormMissing(null)
            setDatabaseId(e.target.value)
          }}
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
          onChange={(e) => {
            setPinnedForm(null)
            setFormMissing(null)
            setFormId(e.target.value)
          }}
        >
          {/* A link names a form the current database's list may not return (RLK-001 rule 5).
              Without an option for it the select falls back to its first option, so the control
              names one form while the panel below shows another - or none. The open form is an
              option whether or not the list holds it. */}
          {formId && !formMissing && !forms.some((f) => f.id === formId) ? (
            <option value={formId}>{form?.title ?? pinnedTitle ?? formId}</option>
          ) : null}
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
          onSelect={(id) => {
            setPinnedForm(null)
            setFormMissing(null)
            setFormId(id)
          }}
        />
      ) : null}
      {formMissing ? (
        <Callout tone="warning">{t('s4.el.forms.missing', { id: formMissing })}</Callout>
      ) : null}
      {!form && loading ? (
        <LoadingStatus label={t('l7.common.loading')} />
      ) : !form ? (
        // A pinned form the list did not return is not an empty database, and saying so would be a
        // claim the page cannot make.
        formMissing || pinnedForm !== null ? null : (
          <p>{t('s4.el.forms.empty')}</p>
        )
      ) : (
        <>
          <div className="flex flex-wrap items-center gap-2">
            <h2 className="text-lg font-semibold">{form.title}</h2>
            <Badge tone={form.state === 'published' ? 'success' : 'neutral'}>
              {t(formStateKey(form.state))}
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
