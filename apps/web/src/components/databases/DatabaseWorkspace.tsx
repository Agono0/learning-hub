'use client'
import { formatDate } from '@learning-hub/core/i18n/format-dates'
import { useConfirm } from '@/components/ui/use-confirm'
import React, { useCallback, useEffect, useRef, useState } from 'react'
import {
  findDuplicates,
  loadViewConfig,
  supportsUnique,
  validateView,
  type DuplicateGroup,
  type ViewConfig,
  type CellValue,
  type DatabaseState,
  type PropertyType,
  type QueryResult,
} from '@learning-hub/core/databases/index'
import { apiGet, apiSend } from '@/lib/transport'
import { PropertyTypeOptions } from './PropertyTypeOptions'
import { useStoredSetting } from '@/lib/settings-store'
import { readDeviceStorage, removeDeviceStorage, writeDeviceStorage } from '@/lib/device-storage'
import {
  readViewDraft,
  viewDraftKey,
  sameConfig,
  draftConflict,
  type ViewDraft,
} from '@/lib/database-view-drafts'
import { DatabaseViewSettings } from './DatabaseViewSettings'
import { databaseRequest, queryDatabaseDraft, databaseViewPayload } from '@/lib/databases-api'
import { mergeDuplicateGroup, mergeSummaryLines, undoMerge, type MergeResponse } from './merge-flow'
import { DatabaseTimeline } from './DatabaseTimeline'
import { DatabaseChart } from './DatabaseChart'
import { DatabaseFeed } from './DatabaseFeed'
import { DatabaseForm } from './DatabaseForm'
import { DatabaseGallery } from './DatabaseGallery'
import { DatabaseCalendar } from './DatabaseCalendar'
import { RowPanel } from './RowPanel'
import { RowTemplatePicker } from './RowTemplatePicker'
import { newRowTemplateChoice, type RowTemplate } from '@learning-hub/core/databases/templates'
import { DatabaseTable } from './DatabaseTable'
import { DatabaseTransfer } from './DatabaseTransfer'
import { DatabaseImportNew } from './DatabaseImportNew'
import { DatabaseBulkActions } from './DatabaseBulkActions'
import { DatabaseTrash } from './DatabaseTrash'
import { DatabaseMergePanel } from './DatabaseMergePanel'
import { DatabaseLockControl } from './DatabaseLockControl'
import { DatabasePropertyConvert } from './DatabasePropertyConvert'
import { EntityPicker } from '@/components/designer/EntityPicker'
import {
  toggleRowSelection,
  selectVisibleRows,
  hiddenSelectedCount,
  type RowSelection,
} from '@/lib/database-selection'
import { useAppTranslator } from '@/lib/use-app-translator'
import './databases-lane-catalogs'
import { databaseRefusalText } from '@/lib/database-refusal'
import { LoadFailure } from '@/ui/LoadFailure'
import { previousOffset } from '@/components/cards/pager'
const control =
  'min-h-11 min-w-0 rounded-lg border border-neutral-300 bg-transparent px-3 py-2 text-sm dark:border-neutral-600'

/** Rows asked for per page. The step back uses the rows the server served, this is only its floor. */
const ROWS_PER_PAGE = 100
type Summary = { id: string; title: string; pageId: string }
export function DatabaseWorkspace() {
  const { ask, confirmDialog } = useConfirm()
  const [workspaces, setWorkspaces] = useState<{ id: string; name: string }[]>([]),
    [scope, setScope] = useState('')
  const [collections, setCollections] = useState<Summary[]>([]),
    [id, setId] = useState('')
  const [database, setDatabase] = useState<DatabaseState | null>(null),
    [viewId, setViewId] = useState('')
  const [result, setResult] = useState<QueryResult>({
    rows: [],
    groups: [],
    total: 0,
    nextOffset: null,
  })
  const [offset, setOffset] = useState(0),
    [search, setSearch] = useState(''),
    [error, setError] = useState(''),
    // Each read on this page keeps its own failure, so a retry re-runs the read that failed rather
    // than the whole panel. `error` stays the write-failure line.
    [templatesError, setTemplatesError] = useState<unknown>(null),
    [workspacesError, setWorkspacesError] = useState<unknown>(null),
    [collectionsError, setCollectionsError] = useState<unknown>(null),
    [databaseError, setDatabaseError] = useState<unknown>(null),
    [loading, setLoading] = useState(false),
    [busy, setBusy] = useState(false)
  const [mergeGroups, setMergeGroups] = useState<DuplicateGroup[] | null>(null)
  /** The receipt of the last merge, while the server still honours its undo. */
  const [mergeUndo, setMergeUndo] = useState<string | null>(null)
  /** A merge the server answered with a plan again: nothing was written, the panel stays open. */
  const [mergeNotApplied, setMergeNotApplied] = useState(false)
  const [propertyType, setPropertyType] = useState<PropertyType>('text'),
    [propertyName, setPropertyName] = useState('')
  const [draft, setDraft] = useState<ViewDraft | null>(null),
    [revision, setRevision] = useState(0)
  const locale = useStoredSetting<string>('language.locale')
  const { t } = useAppTranslator(locale)
  // Stored range values are instants at UTC midnight; a reader sees a date, not the stored text.
  const stampText = (value: string) => {
    const date = new Date(value)
    return Number.isNaN(date.getTime())
      ? value
      : formatDate(date, locale, { dateStyle: 'medium', timeZone: 'UTC' })
  }
  const [selection, setSelection] = useState<RowSelection>({ ids: [], anchor: null })
  const [openRowId, setOpenRowId] = useState<string | null>(null)
  // An open row belongs to the collection it was opened in. The key is read here, not only listed,
  // so the panel closes on a change of collection rather than on every render of the same one.
  const openRowKey = useRef(`${scope}\u0000${id}`)
  useEffect(() => {
    const key = `${scope}\u0000${id}`
    if (openRowKey.current === key) return
    openRowKey.current = key
    setOpenRowId(null)
  }, [scope, id])
  const [rowTemplates, setRowTemplates] = useState<RowTemplate[]>([])
  const [pendingRow, setPendingRow] = useState<{
    title: string
    values: Record<string, CellValue>
  } | null>(null)
  const [viewportWidth, setViewportWidth] = useState(360)
  useEffect(() => {
    const update = () => setViewportWidth(window.innerWidth)
    update()
    window.addEventListener('resize', update)
    return () => window.removeEventListener('resize', update)
  }, [])
  const readRuns = useRef({ templates: 0, workspaces: 0, collections: 0 })
  const loadTemplates = useCallback(async () => {
    const run = ++readRuns.current.templates
    setPendingRow(null)
    setRowTemplates([])
    if (!id || !scope) return
    try {
      const { templates } = await databaseRequest<{ templates: RowTemplate[] }>(
        `databases/${id}/row-templates`,
        scope,
      )
      if (readRuns.current.templates !== run) return
      setRowTemplates(templates)
      setTemplatesError(null)
    } catch (e) {
      if (readRuns.current.templates === run) setTemplatesError(e)
    }
  }, [id, scope])

  useEffect(() => {
    // A write elsewhere in this panel bumps the local revision counter and this read is one of the
    // things it refreshes, so the counter is read here rather than listed as a dependency the
    // effect never uses. Same shape as the database read below.
    void revision
    void loadTemplates()
  }, [loadTemplates, revision])
  const sequence = useRef(0)
  useEffect(() => {
    setSelection({ ids: [], anchor: null })
  }, [scope, id, viewId])
  useEffect(() => {
    const clear = (e: KeyboardEvent) => {
      if (e.key === 'Escape') setSelection({ ids: [], anchor: null })
    }
    window.addEventListener('keydown', clear)
    return () => window.removeEventListener('keydown', clear)
  }, [])
  const loadWorkspaces = useCallback(async () => {
    const run = ++readRuns.current.workspaces
    try {
      const r = await apiGet<{ workspaces: { id: string; name: string }[] }>('/api/workspaces')
      if (readRuns.current.workspaces !== run) return
      setWorkspaces(r.workspaces)
      // A stored workspace that no longer exists must not silently become the first
      // one: every request on this page is scoped by this id. Leave the picker empty
      // so the reader chooses, and only default when nothing was ever stored.
      const stored = readDeviceStorage('databases-active-workspace')
      const remembered = stored ? r.workspaces.find((w) => w.id === stored)?.id : undefined
      setScope(remembered ?? (stored ? '' : (r.workspaces[0]?.id ?? '')))
      setWorkspacesError(null)
    } catch (e) {
      if (readRuns.current.workspaces === run) setWorkspacesError(e)
    }
  }, [])

  useEffect(() => {
    void loadWorkspaces()
  }, [loadWorkspaces])
  const loadCollections = useCallback(async () => {
    setDatabase(null)
    setCollections([])
    setId('')
    setViewId('')
    setOffset(0)
    setSearch('')
    if (!scope) return
    writeDeviceStorage('databases-active-workspace', scope)
    const run = ++readRuns.current.collections
    try {
      const r = await databaseRequest<{ databases: Summary[] }>('databases', scope)
      if (readRuns.current.collections !== run) return
      setCollections(r.databases)
      setId(r.databases[0]?.id ?? '')
      setCollectionsError(null)
    } catch (e) {
      if (readRuns.current.collections === run) setCollectionsError(e)
    }
  }, [scope])

  useEffect(() => {
    void loadCollections()
  }, [loadCollections])
  const loadDatabase = useCallback(async () => {
    if (!scope || !id) {
      setDatabase(null)
      return
    }
    const n = ++sequence.current
    setLoading(true)
    // A new load supersedes the previous one's verdict: without this, a failed load leaves its
    // alert up while the retry is in flight, and a successful retry leaves it up for good.
    setDatabaseError(null)
    try {
      const { database: d } = await databaseRequest<{ database: DatabaseState }>(
        `databases/${id}`,
        scope,
      )
      // A reply without a views list is a refused load, not a database to draw.
      if (!d || !Array.isArray(d.views) || d.views.length === 0)
        throw new Error('The collection did not load.')
      const selected = d.views.some((v) => v.id === viewId) ? viewId : d.defaultViewId
      const savedView = d.views.find((v) => v.id === selected)!
      const local = readViewDraft(
        readDeviceStorage(viewDraftKey(scope, id, selected)),
        d,
        savedView,
      )
      const rows = await queryDatabaseDraft(
        id,
        scope,
        selected,
        local?.config ?? savedView.config,
        { offset, limit: ROWS_PER_PAGE, search, locale: locale.startsWith('ar') ? 'ar' : 'en' },
      )
      if (!rows || !Array.isArray(rows.rows)) throw new Error('The rows did not load.')
      if (n === sequence.current) {
        setDatabase(d)
        setViewId(selected)
        setResult(rows)
        setDraft(local)
      }
    } catch (e: unknown) {
      // A refused row query is a state of this surface, not a blank grid: name it, in the
      // reader's language, even when the rejection carries no message of its own.
      if (n === sequence.current) setDatabaseError(e)
    } finally {
      if (n === sequence.current) setLoading(false)
    }
  }, [scope, id, viewId, offset, search, locale])

  useEffect(() => {
    // the local revision counter is the trigger: a bump re-runs this read
    void revision
    void loadDatabase()
  }, [loadDatabase, revision])
  async function action(fn: () => Promise<void>) {
    setError('')
    setBusy(true)
    try {
      await fn()
      setRevision((r) => r + 1)
    } catch (e) {
      setError(databaseRefusalText(e, 'failure.what.change', locale))
    } finally {
      setBusy(false)
    }
  }
  /**
   * Merge one duplicate group (DBS-469): the route only plans a merge until it gets the
   * fingerprint its preview returned, so ask, show the preview's own record, then send it back.
   */
  async function applyMerge(
    survivorId: string,
    absorbedIds: string[],
    picks: Record<string, string>,
  ) {
    if (!id || !database) return
    setBusy(true)
    setError('')
    setMergeNotApplied(false)
    try {
      const outcome = await mergeDuplicateGroup(
        { survivorId, absorbedIds, picks },
        (body) => databaseRequest<MergeResponse>(`databases/${id}/merge`, scope, 'POST', body),
        (body, fingerprint) =>
          databaseRequest<MergeResponse>(`databases/${id}/merge`, scope, 'POST', {
            ...body,
            fingerprint,
          }),
        (preview) =>
          ask({
            title: t('database.merge.title'),
            description: mergeSummaryLines(preview.record, database).join(' · '),
            confirmLabel: t('database.merge.apply'),
            cancelLabel: t('database.merge.close'),
          }),
      )
      if (outcome.status === 'declined') return
      if (outcome.status === 'not_committed') {
        // Nothing was written. Keep the panel open and say so, rather than closing over a merge
        // that did not happen - the shape of the bug this branch is fixing.
        setMergeNotApplied(true)
        return
      }
      setMergeGroups(null)
      setMergeUndo(outcome.result.undoToken)
      setRevision((n) => n + 1)
    } catch (failure) {
      setError(databaseRefusalText(failure, 'failure.what.change', locale))
    } finally {
      setBusy(false)
    }
  }
  /** Reverse the last merge while its receipt lives on the server. */
  async function undoLastMerge(token: string) {
    if (!id) return
    setBusy(true)
    setError('')
    try {
      await undoMerge(token, (body) =>
        databaseRequest(`databases/${id}/merge`, scope, 'POST', body),
      )
      setMergeUndo(null)
      setRevision((n) => n + 1)
    } catch (failure) {
      setError(databaseRefusalText(failure, 'failure.what.change', locale))
    } finally {
      setBusy(false)
    }
  }
  async function createRowWithTemplate(
    input: { title: string; values: Record<string, CellValue> },
    templateId?: string,
  ) {
    await action(async () => {
      const response = await databaseRequest<{ row: { id: string } }>(
        `databases/${id}/rows`,
        scope,
        'POST',
        {
          ...input,
          surface: 'draft',
          ...(templateId ? { templateId } : {}),
        },
      )
      setPendingRow(null)
      setOpenRowId(response.row.id)
      setOffset(0)
    })
  }
  async function addRow(group: { propertyId: string; value: CellValue } | null) {
    const title = window.prompt(t('database.workspace.rowTitle'))
    if (title === null) return
    const input = { title, values: group ? { [group.propertyId]: group.value } : {} }
    const choice = newRowTemplateChoice(rowTemplates, 'grid')
    if (choice.picker) {
      setPendingRow(input)
      return
    }
    await createRowWithTemplate(input, choice.templateId ?? undefined)
  }
  async function refreshList() {
    const r = await databaseRequest<{ databases: Summary[] }>('databases', scope)
    setCollections(r.databases)
    // A collection can leave this list while it is the selected one: another seat deleted it, or
    // this seat lost the read. `setCollections` alone leaves `id` naming the gone one, and the
    // select draws its placeholder because no option carries that value any more - so the screen
    // asks for a choice the state has already made, and the next row read is aimed at a collection
    // that is not in the list. Clear the selection with the list: `loadDatabase` reads `!id` as
    // nothing chosen and drops the grid, which is what the select is already showing. The three
    // callers are unaffected - each creates or renames a collection whose id is in the reply.
    if (id && !r.databases.some((d) => d.id === id)) {
      setDatabase(null)
      setId('')
      setViewId('')
      setOffset(0)
    }
  }
  async function viewAction(body: unknown) {
    const action = body as {
      action: string
      view?: import('@learning-hub/core/databases/index').DatabaseView
    }
    const payload =
      action.action === 'update' && action.view
        ? { action: 'update', view: databaseViewPayload(action.view) }
        : body
    await databaseRequest(`databases/${id}/views`, scope, 'POST', payload)
  }
  const view = database?.views?.find((v) => v.id === viewId)
  // Every stored view is read through the repair pass (DBS-278): a clause, sort or group that
  // names a property the database no longer has is dropped, and a config that cannot be read at all
  // comes back as the default grid with the raw value kept.
  const loaded = database && view ? loadViewConfig(database, view) : null
  const effectiveConfig = draft?.config ?? loaded?.config ?? view?.config
  const effectiveDatabase =
    database && view && effectiveConfig
      ? {
          ...database,
          views: database.views.map((v) =>
            v.id === viewId ? { ...v, config: effectiveConfig } : v,
          ),
        }
      : database
  function updateDraft(config: ViewConfig) {
    if (!database || !view) return
    try {
      validateView(database, { ...view, config })
      const next: ViewDraft = {
        version: 1,
        base: draft?.base ?? structuredClone(view.config),
        config: structuredClone(config),
        savedAt: Date.now(),
      }
      const key = viewDraftKey(scope, id, viewId)
      if (sameConfig(config, view.config)) {
        try {
          localStorage.removeItem(key)
        } catch {
          // A blocked device cannot hold a stale draft either; the view change below still applies.
        }
        setDraft(null)
      } else {
        // The view change is applied in memory; a device that refuses the draft is reported by the
        // storage notice, not by a "change failed" for something that did change.
        writeDeviceStorage(key, JSON.stringify(next))
        setDraft(next)
      }
      setOffset(0)
      setRevision((r) => r + 1)
    } catch (e) {
      setError(databaseRefusalText(e, 'failure.what.change', locale))
    }
  }

  // Pages uses its own saved workspace. Carry this collection's scope only when
  // following a page link, rather than changing it while browsing collections.
  function carryPageScope(event: React.MouseEvent<HTMLElement>) {
    const target = event.target instanceof Element ? event.target.closest('a[href]') : null
    if (scope && target?.getAttribute('href')?.startsWith('/p?pageId='))
      writeDeviceStorage('pages-active-workspace', scope)
  }

  const openRow = database?.rows?.find((row) => row.id === openRowId)
  return (
    <div
      className="mx-auto max-w-7xl px-4 pt-8 pb-28 text-neutral-900 sm:px-6 dark:text-neutral-100"
      onClickCapture={carryPageScope}
      onAuxClickCapture={carryPageScope}
    >
      {pendingRow && (
        <RowTemplatePicker
          templates={rowTemplates}
          locale={locale}
          onPick={(templateId) => void createRowWithTemplate(pendingRow, templateId)}
          onBlank={() => void createRowWithTemplate(pendingRow)}
        />
      )}
      {database && openRow && (
        <div className="fixed inset-y-0 end-0 z-40 max-w-full overflow-auto shadow-xl">
          <RowPanel
            database={database}
            row={openRow}
            locale={locale}
            direction={locale === 'ar' ? 'rtl' : 'ltr'}
            viewportWidth={viewportWidth}
            order={result.rows.map((row) => row.id)}
            onNavigate={setOpenRowId}
            onClose={() => setOpenRowId(null)}
            onSaveTemplate={() =>
              action(async () => {
                await databaseRequest(`databases/${id}/row-templates`, scope, 'POST', {
                  name: openRow.title || t('database.row.untitled'),
                  values: openRow.values,
                })
              })
            }
            onOpenAsPage={() => {
              writeDeviceStorage('pages-active-workspace', scope)
              window.location.assign(`/p?pageId=${encodeURIComponent(openRow.pageId)}`)
            }}
            onEditCell={(propertyId, value) =>
              action(async () => {
                await databaseRequest(`databases/${id}/rows/${openRow.id}`, scope, 'PATCH', {
                  action: 'cell',
                  propertyId,
                  value,
                })
              })
            }
          />
        </div>
      )}
      <header className="mb-6">
        <p className="text-xs uppercase tracking-widest opacity-60">
          {t('database.workspace.local')}
        </p>
        <h1 className="mt-2 text-3xl font-semibold">{t('database.workspace.title')}</h1>
        <p className="mt-2 text-sm opacity-70">{t('database.workspace.subtitle')}</p>
        {draft ? (
          <p
            role="status"
            className="mt-2 inline-flex items-center rounded-full border border-amber-500/40 px-3 py-1 text-xs"
          >
            {t('database.views.modified')}
          </p>
        ) : null}
      </header>
      {workspacesError ? (
        <div className="mb-4">
          <LoadFailure
            error={workspacesError}
            what="failure.what.workspaces"
            onRetry={() => void loadWorkspaces()}
          />
        </div>
      ) : null}
      {collectionsError ? (
        <div className="mb-4">
          <LoadFailure
            error={collectionsError}
            what="failure.what.databases"
            onRetry={() => void loadCollections()}
          />
        </div>
      ) : null}
      {databaseError ? (
        <div className="mb-4">
          <LoadFailure
            error={databaseError}
            what="failure.what.databaseRows"
            onRetry={() => void loadDatabase()}
          />
        </div>
      ) : null}
      {templatesError ? (
        <div className="mb-4">
          <LoadFailure
            error={templatesError}
            what="failure.what.databaseRows"
            onRetry={() => void loadTemplates()}
          />
        </div>
      ) : null}
      {error && (
        <div
          role="alert"
          className="mb-4 flex flex-wrap items-center gap-2 rounded-lg border border-rose-400 p-3"
        >
          <span>{error}</span>
          <button type="button" className={control} onClick={() => setRevision((r) => r + 1)}>
            {t('s4.el.shared.loadFailure.tryAgain')}
          </button>
        </div>
      )}
      {loading &&
        (view === undefined || !['calendar', 'timeline', 'chart'].includes(view.layout)) && (
          <p role="status" className="mb-4 text-sm opacity-70">
            {t('database.workspace.loadingRows')}
          </p>
        )}
      <fieldset disabled={busy} className="mb-5 flex min-w-0 flex-wrap items-end gap-3">
        <legend className="sr-only">{t('database.workspace.chooseCollection')}</legend>
        <label className="grid min-w-0 gap-1">
          {t('database.workspace.workspace')}
          <select
            aria-label={t('database.workspace.label')}
            className={control}
            value={scope}
            onChange={(e) => setScope(e.target.value)}
          >
            <option value="">{t('database.workspace.chooseWorkspace')}</option>
            {workspaces.map((w) => (
              <option key={w.id} value={w.id}>
                {w.name}
              </option>
            ))}
          </select>
        </label>
        <button
          className={control}
          onClick={() => {
            const name = window.prompt(t('database.workspace.workspaceName'))
            if (name?.trim())
              void action(async () => {
                const r = await apiSend<{ workspace: { id: string; name: string } }>(
                  '/api/workspaces',
                  'POST',
                  { action: 'create', name },
                )
                setWorkspaces([...workspaces, r.workspace])
                setScope(r.workspace.id)
              })
          }}
        >
          {t('database.workspace.newWorkspace')}
        </button>
        <div className="grid min-w-0 gap-1">
          {t('database.workspace.collection')}
          {/* DSG-601's picker replaces the select that stood here: searchable, keyboard first, and
              it says so when the chosen collection is gone instead of drawing a placeholder the
              state disagrees with. The options are the list this surface already reads, and a
              collection carries one title, so `nameAr` stays unset rather than repeating it. */}
          <EntityPicker
            scope={{ kind: 'database' }}
            options={collections.map((d) => ({ id: d.id, kind: 'database' as const, name: d.title }))}
            selectedId={id || undefined}
            label={t('database.workspace.collection')}
            onSelect={(option) => {
              // The same collection chosen again is not a change: keep the grid and its draft.
              if (option.id === id) return
              setDatabase(null)
              setViewId('')
              setOffset(0)
              setId(option.id)
            }}
          />
        </div>
        <button
          className={control}
          disabled={!scope}
          onClick={() => {
            const title = window.prompt(t('database.workspace.collectionName'))
            if (title?.trim())
              void action(async () => {
                const r = await databaseRequest<{ database: DatabaseState }>(
                  'databases',
                  scope,
                  'POST',
                  { title },
                )
                await refreshList()
                setViewId('')
                setOffset(0)
                setId(r.database.id)
              })
          }}
        >
          {t('database.workspace.newCollection')}
        </button>
      </fieldset>
      {scope && (
        <DatabaseImportNew
          scope={scope}
          t={t}
          created={async (newId) => {
            // The new database joins the list and becomes the selected one.
            await refreshList()
            setDatabase(null)
            setViewId('')
            setOffset(0)
            setId(newId)
          }}
        />
      )}
      {database && view ? (
        <section className="min-w-0 rounded-2xl border border-neutral-200 p-3 sm:p-5 dark:border-neutral-700">
          <div className="mb-4 flex flex-wrap items-center gap-2">
            <h2 dir="auto" className="me-auto text-xl font-semibold">
              {database.title}
            </h2>
            <button
              className={control}
              disabled={busy}
              onClick={() => {
                const title = window.prompt(t('database.workspace.collectionName'), database.title)
                if (title?.trim())
                  void action(async () => {
                    await databaseRequest(`databases/${id}`, scope, 'PATCH', { title })
                    await refreshList()
                  })
              }}
            >
              {t('database.workspace.renameCollection')}
            </button>
            <a
              className={`${control} underline`}
              href={`/p?pageId=${encodeURIComponent(database.pageId)}`}
            >
              {t('database.workspace.openCollection')}
            </a>
          </div>
          <div
            role="tablist"
            aria-label={t('database.workspace.views')}
            className="mb-3 flex gap-2 overflow-x-auto"
          >
            {database.views.map((v) => (
              <button
                key={v.id}
                role="tab"
                aria-selected={v.id === viewId}
                className={`${control} shrink-0 ${v.id === viewId ? 'bg-neutral-100 dark:bg-neutral-800' : ''}`}
                onClick={() => {
                  setViewId(v.id)
                  setOffset(0)
                }}
              >
                {v.name}
              </button>
            ))}
          </div>
          <fieldset disabled={busy} className="mb-4 flex min-w-0 flex-wrap gap-2">
            <legend className="sr-only">{t('database.workspace.viewActions')}</legend>
            <button
              className={control}
              onClick={() => {
                const name = window.prompt(t('database.workspace.viewName'))
                if (name?.trim())
                  void action(() => viewAction({ action: 'add', name, layout: 'table' }))
              }}
            >
              {t('database.workspace.addView')}
            </button>
            <button
              className={control}
              onClick={() => void action(() => viewAction({ action: 'duplicate', id: viewId }))}
            >
              {t('database.workspace.duplicateView')}
            </button>
            <button
              className={control}
              onClick={() => {
                const name = window.prompt(t('database.workspace.viewName'), view.name)
                if (name?.trim())
                  void action(() => viewAction({ action: 'update', view: { ...view, name } }))
              }}
            >
              {t('database.workspace.renameView')}
            </button>
            <button
              className={control}
              disabled={database.views.length === 1}
              onClick={async () => {
                if (
                  await ask({
                    title: t('database.workspace.deleteViewTitle'),
                    description: t('database.workspace.deleteViewBody'),
                    confirmLabel: t('database.workspace.deleteView'),
                    destructive: true,
                  })
                )
                  void action(() => viewAction({ action: 'delete', id: viewId }))
              }}
            >
              {t('database.workspace.deleteView')}
            </button>
            {loaded && (loaded.reset || loaded.repairs.length > 0) && (
              <p role="status" className="text-xs text-status-warning-text">
                {loaded.reset
                  ? t('database.views.configReset')
                  : t('database.views.configRepaired')}
              </p>
            )}
            <label className="flex flex-wrap items-center gap-2">
              {t('database.workspace.layout')}
              <select
                aria-label={t('database.workspace.viewLayout')}
                className={control}
                value={view.layout}
                onChange={(e) =>
                  void action(() =>
                    viewAction({
                      action: 'convert',
                      id: viewId,
                      layout: e.target.value,
                      groupBy:
                        view.config.groupBy ??
                        (e.target.value === 'board'
                          ? database.properties.find(
                              (p) =>
                                p.deletedAt === null &&
                                ['select', 'checkbox', 'title'].includes(p.type),
                            )?.id
                          : undefined),
                    }),
                  )
                }
              >
                <option value="table">{t('database.workspace.table')}</option>
                <option value="board">{t('database.workspace.board')}</option>
                <option value="list">{t('database.presentation.list')}</option>
                <option value="timeline">{t('database.timeline.title')}</option>
                <option value="chart">{t('database.chart.title')}</option>
                <option value="calendar">{t('database.calendar.title')}</option>
                <option value="gallery">{t('database.views.gallery')}</option>
                <option value="feed">{t('database.views.feed')}</option>
                <option value="form">{t('database.views.form')}</option>
              </select>
            </label>
          </fieldset>
          <div className="mb-4 flex flex-wrap items-end gap-3">
            <label className="grid min-w-0 flex-1 basis-60 gap-1">
              {t('database.workspace.search')}
              <input
                aria-label={t('database.workspace.search')}
                dir="auto"
                className={control}
                value={search}
                onChange={(e) => {
                  setSearch(e.target.value)
                  setOffset(0)
                }}
              />
            </label>
            <button className={control} disabled={busy} onClick={() => void addRow(null)}>
              {t('database.workspace.newRow')}
            </button>
            <button
              className={control}
              disabled={busy || !database}
              onClick={() => setMergeGroups(findDuplicates(database!, {}))}
            >
              {t('database.merge.find')}
            </button>
          </div>
          {search.trim() !== '' && (
            <div className="mb-4 flex flex-wrap items-center gap-2">
              <span className="inline-flex items-center gap-2 rounded-full border border-neutral-300 px-3 py-1 text-sm dark:border-neutral-600">
                <span className="opacity-70">{t('database.workspace.searchChip')}</span>
                <span dir="auto" className="max-w-64 truncate">
                  {search.trim()}
                </span>
                <button
                  type="button"
                  aria-label={t('database.workspace.clearSearch')}
                  onClick={() => {
                    setSearch('')
                    setOffset(0)
                  }}
                >
                  {'×'}
                </button>
              </span>
            </div>
          )}
          {mergeUndo && (
            <div
              role="status"
              className="mb-4 flex flex-wrap items-center gap-3 rounded-lg border border-neutral-300 p-3 text-sm dark:border-neutral-600"
            >
              <button
                type="button"
                className={control}
                disabled={busy}
                onClick={() => void undoLastMerge(mergeUndo)}
              >
                {t('database.bulk.undo')}
              </button>
            </div>
          )}
          {mergeGroups && database && (
            <DatabaseMergePanel
              state={database}
              groups={mergeGroups}
              busy={busy}
              notApplied={mergeNotApplied}
              t={t}
              onClose={() => setMergeGroups(null)}
              onMerge={(survivorId, absorbedIds, picks) =>
                void applyMerge(survivorId, absorbedIds, picks)
              }
            />
          )}
          {scope && id && <DatabaseLockControl scope={scope} id={id} />}
          {scope && id && database && (
            <DatabasePropertyConvert scope={scope} id={id} properties={database.properties} />
          )}
          {effectiveConfig && (
            <DatabaseViewSettings
              state={database}
              view={view}
              config={effectiveConfig}
              modified={!!draft}
              conflict={!!draft && draftConflict(draft, view.config)}
              busy={busy}
              t={t}
              onChange={updateDraft}
              onReset={() => {
                removeDeviceStorage(viewDraftKey(scope, id, viewId))
                setDraft(null)
                setOffset(0)
                setRevision((r) => r + 1)
              }}
              onSave={() =>
                void action(async () => {
                  if (!draft) return
                  await viewAction({ action: 'update', view: { ...view, config: draft.config } })
                  removeDeviceStorage(viewDraftKey(scope, id, viewId))
                  setDraft(null)
                })
              }
            />
          )}
          <DatabaseTransfer
            key={`${scope}:${id}`}
            database={database}
            selected={selection.ids}
            viewId={viewId}
            changed={() => setRevision((r) => r + 1)}
          />
          {view.layout === 'timeline' && (
            <DatabaseTimeline
              key={`${scope}:${id}:${viewId}:timeline`}
              database={database}
              view={{ ...view, config: effectiveConfig! }}
              search={search}
              revision={revision}
              configure={(timeline) => updateDraft({ ...effectiveConfig!, timeline })}
              edit={async (rowId, propertyId, value) => {
                const input = {
                  rowIds: [rowId],
                  change: { kind: 'cell', propertyId, mode: 'set', value },
                }
                const preview = await databaseRequest<{
                  plan: { fingerprint: string; succeeded: string[]; refused: { message: string }[] }
                }>(`databases/${id}/bulk`, scope, 'POST', input)
                if (!preview.plan.succeeded.length)
                  throw new Error(preview.plan.refused.map((r) => r.message).join('; '))
                if (
                  !(await ask({
                    title: t('database.timeline.confirmWrite'),
                    description: `${stampText(value.start)}${value.end ? ` / ${stampText(value.end)}` : ''}`,
                  }))
                )
                  return null
                const result = await databaseRequest<{
                  undoToken: string | null
                  plan: { refused: { message: string }[] }
                }>(`databases/${id}/bulk`, scope, 'POST', {
                  ...input,
                  fingerprint: preview.plan.fingerprint,
                })
                setRevision((r) => r + 1)
                if (result.plan.refused.length)
                  throw new Error(result.plan.refused.map((r) => r.message).join('; '))
                return result.undoToken
              }}
              undo={async (undoToken) => {
                const result = await databaseRequest<{ plan: { refused: { message: string }[] } }>(
                  `databases/${id}/bulk`,
                  scope,
                  'POST',
                  { undoToken },
                )
                setRevision((r) => r + 1)
                if (result.plan.refused.length)
                  throw new Error(result.plan.refused.map((r) => r.message).join('; '))
              }}
            />
          )}
          {view.layout === 'chart' && (
            <DatabaseChart
              database={database}
              view={{ ...view, config: effectiveConfig! }}
              search={search}
              revision={revision}
              configure={(chart) => updateDraft({ ...effectiveConfig!, chart })}
            />
          )}
          {view.layout === 'calendar' && (
            <DatabaseCalendar
              key={`${scope}:${id}:${viewId}:calendar`}
              database={database}
              view={{ ...view, config: effectiveConfig! }}
              search={search}
              revision={revision}
              configure={(calendar) => updateDraft({ ...effectiveConfig!, calendar })}
              create={async (title, propertyId, value) => {
                await databaseRequest(`databases/${id}/rows`, scope, 'POST', {
                  title,
                  values: { [propertyId]: value },
                  surface: 'draft',
                })
                setRevision((r) => r + 1)
              }}
              edit={async (rowId, propertyId, value) => {
                const input = {
                  rowIds: [rowId],
                  change: { kind: 'cell', propertyId, mode: 'set', value },
                }
                const preview = await databaseRequest<{
                  plan: { fingerprint: string; succeeded: string[]; refused: { message: string }[] }
                }>(`databases/${id}/bulk`, scope, 'POST', input)
                if (!preview.plan.succeeded.length)
                  throw new Error(preview.plan.refused.map((r) => r.message).join('; '))
                if (
                  !(await ask({
                    title: t('database.calendar.confirmWrite'),
                    description: `${stampText(value.start)}${value.end ? ` / ${stampText(value.end)}` : ''}`,
                  }))
                )
                  return null
                const result = await databaseRequest<{
                  undoToken: string | null
                  plan: { refused: { message: string }[] }
                }>(`databases/${id}/bulk`, scope, 'POST', {
                  ...input,
                  fingerprint: preview.plan.fingerprint,
                })
                setRevision((r) => r + 1)
                if (result.plan.refused.length)
                  throw new Error(result.plan.refused.map((r) => r.message).join('; '))
                return result.undoToken
              }}
              undo={async (undoToken) => {
                const result = await databaseRequest<{ plan: { refused: { message: string }[] } }>(
                  `databases/${id}/bulk`,
                  scope,
                  'POST',
                  { undoToken },
                )
                setRevision((r) => r + 1)
                if (result.plan.refused.length)
                  throw new Error(result.plan.refused.map((r) => r.message).join('; '))
              }}
            />
          )}
          {view.layout === 'form' && (
            <DatabaseForm
              database={effectiveDatabase!}
              view={{ ...view, config: effectiveConfig! }}
              submit={async (title, values) => {
                await databaseRequest(`databases/${id}/rows`, scope, 'POST', {
                  title,
                  values,
                  surface: 'commit',
                })
                setOffset(0)
                setRevision((r) => r + 1)
              }}
            />
          )}
          {(view.layout === 'gallery' || view.layout === 'feed') && (
            <>
              {view.layout === 'gallery' ? (
                <DatabaseGallery
                  database={effectiveDatabase!}
                  view={{ ...view, config: effectiveConfig! }}
                  result={result}
                  selected={selection.ids}
                  selectionLabel={t('database.bulk.selection')}
                  toggleSelection={(rowId, range) => {
                    try {
                      setSelection(
                        toggleRowSelection(
                          selection,
                          rowId,
                          result.rows.map((r) => r.id),
                          range,
                        ),
                      )
                    } catch {
                      setError(t('database.bulk.limit'))
                    }
                  }}
                  edit={async (rowId, propertyId, value) => {
                    await databaseRequest(`databases/${id}/rows/${rowId}`, scope, 'PATCH', {
                      action: 'cell',
                      propertyId,
                      value,
                    })
                    setRevision((r) => r + 1)
                  }}
                  trash={async (rowId) =>
                    action(async () => {
                      await databaseRequest(`databases/${id}/rows/${rowId}`, scope, 'DELETE')
                    })
                  }
                />
              ) : (
                <DatabaseFeed
                  database={effectiveDatabase!}
                  view={{ ...view, config: effectiveConfig! }}
                  result={result}
                  edit={async (rowId, propertyId, value) => {
                    await databaseRequest(`databases/${id}/rows/${rowId}`, scope, 'PATCH', {
                      action: 'cell',
                      propertyId,
                      value,
                    })
                    setRevision((r) => r + 1)
                  }}
                  trash={async (rowId) =>
                    action(async () => {
                      await databaseRequest(`databases/${id}/rows/${rowId}`, scope, 'DELETE')
                    })
                  }
                />
              )}
            </>
          )}
          {!['calendar', 'timeline', 'chart', 'gallery', 'feed', 'form'].includes(view.layout) && (
            <>
              <p role="status" className="text-sm">
                {t('database.bulk.counts', {
                  count: selection.ids.length,
                  hidden: hiddenSelectedCount(
                    selection.ids,
                    result.rows.map((r) => r.id),
                  ),
                })}
              </p>
              {selection.ids.length > 0 && (
                <button className={control} onClick={() => setSelection({ ids: [], anchor: null })}>
                  {t('database.bulk.clearSelection')}
                </button>
              )}
              <DatabaseBulkActions
                key={`${scope}:${id}:bulk`}
                database={database}
                selected={selection.ids}
                changed={() => setRevision((r) => r + 1)}
              />
              <DatabaseTrash
                key={`${scope}:${id}:trash`}
                database={database}
                revision={revision}
                changed={() => setRevision((r) => r + 1)}
              />
              <DatabaseTable
                openRow={setOpenRowId}
                changed={() => setRevision((r) => r + 1)}
                selected={selection.ids}
                selectionLabel={t('database.bulk.selection')}
                createRow={addRow}
                selectGroup={(rowIds, checked) => {
                  try {
                    setSelection(selectVisibleRows(selection, rowIds, checked))
                  } catch {
                    setError(t('database.bulk.limit'))
                  }
                }}
                selectWindow={(checked) => {
                  try {
                    setSelection(
                      selectVisibleRows(
                        selection,
                        result.rows.map((r) => r.id),
                        checked,
                      ),
                    )
                  } catch {
                    setError(t('database.bulk.limit'))
                  }
                }}
                toggleSelection={(rowId, range) => {
                  try {
                    setSelection(
                      toggleRowSelection(
                        selection,
                        rowId,
                        result.rows.map((r) => r.id),
                        range,
                      ),
                    )
                  } catch {
                    setError(t('database.bulk.limit'))
                  }
                }}
                database={effectiveDatabase!}
                result={result}
                viewId={viewId}
                edit={async (rowId, propertyId, value: CellValue) => {
                  await databaseRequest(`databases/${id}/rows/${rowId}`, scope, 'PATCH', {
                    action: 'cell',
                    propertyId,
                    value,
                  })
                  setRevision((r) => r + 1)
                }}
                trash={async (rowId) =>
                  action(async () => {
                    await databaseRequest(`databases/${id}/rows/${rowId}`, scope, 'DELETE')
                  })
                }
              />
            </>
          )}
          <nav
            aria-label={t('database.workspace.rowWindows')}
            className="my-4 flex flex-wrap items-center gap-3"
          >
            <button
              className={control}
              disabled={busy || offset === 0}
              // Step by the page this one started at, not by a constant: the server can serve a
              // shorter window than asked for, and a fixed step then skips the rows in between
              // (#2563). Same helper the card browser pages with.
              onClick={() => setOffset(previousOffset(offset, result.rows.length || ROWS_PER_PAGE))}
            >
              {t('database.workspace.previousRows')}
            </button>
            <span role="status" dir="auto">
              {t('database.workspace.rowRange', {
                from: result.total ? offset + 1 : 0,
                to: offset + result.rows.length,
                total: result.total,
              })}
            </span>
            <button
              className={control}
              disabled={busy || result.nextOffset === null}
              onClick={() => setOffset(result.nextOffset!)}
            >
              {t('database.workspace.nextRows')}
            </button>
          </nav>
          <details className="mt-5 border-t pt-3">
            <summary className="min-h-11 cursor-pointer py-2 font-medium">
              {t('database.workspace.settings')}
            </summary>
            <form
              className="my-3 flex flex-wrap gap-2"
              onSubmit={(e) => {
                e.preventDefault()
                void action(async () => {
                  await databaseRequest(`databases/${id}/properties`, scope, 'POST', {
                    action: 'add',
                    name: propertyName,
                    type: propertyType,
                  })
                  setPropertyName('')
                })
              }}
            >
              <label className="grid min-w-0 gap-1">
                {t('database.workspace.propertyName')}
                <input
                  aria-label={t('database.workspace.propertyName')}
                  className={control}
                  value={propertyName}
                  onChange={(e) => setPropertyName(e.target.value)}
                  required
                  maxLength={4096}
                />
              </label>
              <label className="grid gap-1">
                {t('database.workspace.propertyType')}
                <select
                  aria-label={t('database.workspace.propertyType')}
                  className={control}
                  value={propertyType}
                  onChange={(e) => setPropertyType(e.target.value as PropertyType)}
                >
                  <PropertyTypeOptions t={t} />
                </select>
              </label>
              <button className={`${control} self-end`} disabled={busy}>
                {t('database.workspace.addProperty')}
              </button>
            </form>
            {database.properties.map((p) => (
              <div key={p.id} className="my-2 flex flex-wrap items-center gap-2">
                <span className="min-w-0 break-all" dir="auto">
                  {p.name} ({p.type})
                  {p.deletedAt !== null ? ` ${t('database.workspace.trashed')}` : ''}
                </span>
                <button
                  className={control}
                  disabled={busy || p.deletedAt !== null}
                  onClick={() => {
                    const name = window.prompt(t('database.workspace.propertyName'), p.name)
                    if (name?.trim())
                      void action(async () => {
                        await databaseRequest(`databases/${id}/properties`, scope, 'POST', {
                          action: 'rename',
                          id: p.id,
                          name,
                        })
                      })
                  }}
                >
                  {t('database.workspace.rename')}
                </button>
                {p.type !== 'title' && (
                  <button
                    className={control}
                    disabled={busy}
                    onClick={() =>
                      void action(async () => {
                        await databaseRequest(`databases/${id}/properties`, scope, 'POST', {
                          action: p.deletedAt === null ? 'trash' : 'restore',
                          id: p.id,
                        })
                      })
                    }
                  >
                    {p.deletedAt === null
                      ? t('database.workspace.trashProperty')
                      : t('database.workspace.restoreProperty')}
                  </button>
                )}
                {p.type === 'formula' && (
                  <button
                    className={control}
                    disabled={busy || p.deletedAt !== null}
                    onClick={() => {
                      const formula = window.prompt(
                        t('database.workspace.formulaPrompt'),
                        p.config.formula ?? '',
                      )
                      if (formula !== null)
                        void action(async () => {
                          await databaseRequest(`databases/${id}/properties`, scope, 'POST', {
                            action: 'configure',
                            id: p.id,
                            config: { formula },
                          })
                        })
                    }}
                  >
                    {t('database.workspace.editFormula')}
                  </button>
                )}
                {p.type !== 'title' &&
                  !['formula', 'rollup', 'created_time', 'edited_time'].includes(p.type) && (
                    <button
                      className={control}
                      disabled={busy || p.deletedAt !== null}
                      aria-pressed={p.config.required === true}
                      onClick={() =>
                        void action(async () => {
                          await databaseRequest(`databases/${id}/properties`, scope, 'POST', {
                            action: 'configure',
                            id: p.id,
                            config: { ...p.config, required: p.config.required !== true },
                          })
                        })
                      }
                    >
                      {t('database.workspace.required')}
                    </button>
                  )}
                {supportsUnique(p.type) && (
                  <button
                    className={control}
                    disabled={busy || p.deletedAt !== null}
                    aria-pressed={p.config.unique === true}
                    onClick={() =>
                      void action(async () => {
                        await databaseRequest(`databases/${id}/properties`, scope, 'POST', {
                          action: 'configure',
                          id: p.id,
                          config: { ...p.config, unique: p.config.unique !== true },
                        })
                      })
                    }
                  >
                    {t('database.workspace.unique')}
                  </button>
                )}
                {['select', 'multi_select', 'number', 'text'].includes(p.type) && (
                  <button
                    className={control}
                    disabled={busy || p.deletedAt !== null}
                    onClick={() => {
                      const raw = window.prompt(
                        t('database.workspace.propertyConfig'),
                        JSON.stringify(p.config),
                      )
                      if (raw !== null)
                        void action(async () => {
                          await databaseRequest(`databases/${id}/properties`, scope, 'POST', {
                            action: 'configure',
                            id: p.id,
                            config: JSON.parse(raw),
                          })
                        })
                    }}
                  >
                    {t('database.workspace.configure')}
                  </button>
                )}
              </div>
            ))}
          </details>
        </section>
      ) : (
        <p className="rounded-xl border border-neutral-200 p-6 dark:border-neutral-700">
          {t('database.workspace.empty')}
        </p>
      )}
      {confirmDialog}
    </div>
  )
}
