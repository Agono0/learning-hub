'use client'
import React, { useEffect, useRef, useState } from 'react'
import {
  PROPERTY_TYPES,
  type CellValue,
  type DatabaseState,
  type PropertyType,
  type QueryResult,
} from '@learning-hub/core/databases/index'
import { apiGet, apiSend } from '@/lib/transport'
import { databaseRequest } from '@/lib/databases-api'
import { DatabaseTable } from './DatabaseTable'
const control =
  'min-h-11 min-w-0 rounded-lg border border-neutral-300 bg-transparent px-3 py-2 text-sm dark:border-neutral-600'
type Summary = { id: string; title: string; pageId: string }
export function DatabaseWorkspace() {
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
    [busy, setBusy] = useState(false)
  const [propertyType, setPropertyType] = useState<PropertyType>('text'),
    [propertyName, setPropertyName] = useState('')
  const [settings, setSettings] = useState(''),
    [revision, setRevision] = useState(0)
  const sequence = useRef(0)
  useEffect(() => {
    let alive = true
    apiGet<{ workspaces: { id: string; name: string }[] }>('/api/workspaces')
      .then((r) => {
        if (alive) {
          setWorkspaces(r.workspaces)
          setScope(
            r.workspaces.find((w) => w.id === localStorage.getItem('databases-active-workspace'))
              ?.id ??
              r.workspaces[0]?.id ??
              '',
          )
        }
      })
      .catch((e) => {
        if (alive) setError(e.message)
      })
    return () => {
      alive = false
    }
  }, [])
  useEffect(() => {
    setError('')
    setDatabase(null)
    setCollections([])
    setId('')
    setViewId('')
    setOffset(0)
    setSearch('')
    if (!scope) return
    localStorage.setItem('databases-active-workspace', scope)
    let alive = true
    databaseRequest<{ databases: Summary[] }>('databases', scope)
      .then((r) => {
        if (alive) {
          setCollections(r.databases)
          setId(r.databases[0]?.id ?? '')
        }
      })
      .catch((e) => {
        if (alive) setError(e.message)
      })
    return () => {
      alive = false
    }
  }, [scope])
  useEffect(() => {
    if (!scope || !id) {
      setDatabase(null)
      return
    }
    let alive = true
    const n = ++sequence.current
    databaseRequest<{ database: DatabaseState }>(`databases/${id}`, scope)
      .then(async ({ database: d }) => {
        const selected = d.views.some((v) => v.id === viewId) ? viewId : d.defaultViewId
        const q = new URLSearchParams({
          viewId: selected,
          offset: String(offset),
          limit: '100',
          search,
          locale: document.documentElement.lang.startsWith('ar') ? 'ar' : 'en',
        })
        const rows = await databaseRequest<QueryResult>(`databases/${id}/rows?${q}`, scope)
        if (alive && n === sequence.current) {
          setDatabase(d)
          setViewId(selected)
          setResult(rows)
          setSettings(JSON.stringify(d.views.find((v) => v.id === selected)!.config, null, 2))
        }
      })
      .catch((e) => {
        if (alive) setError(e.message)
      })
    return () => {
      alive = false
    }
  }, [scope, id, viewId, offset, search, revision])
  async function action(fn: () => Promise<void>) {
    setError('')
    setBusy(true)
    try {
      await fn()
      setRevision((r) => r + 1)
    } catch (e) {
      setError(e instanceof Error ? e.message : 'Request failed')
    } finally {
      setBusy(false)
    }
  }
  async function refreshList() {
    const r = await databaseRequest<{ databases: Summary[] }>('databases', scope)
    setCollections(r.databases)
  }
  async function viewAction(body: unknown) {
    await databaseRequest(`databases/${id}/views`, scope, 'POST', body)
  }
  const view = database?.views.find((v) => v.id === viewId)
  return (
    <main className="mx-auto max-w-7xl px-4 pt-8 pb-28 text-neutral-900 sm:px-6 dark:text-neutral-100">
      <header className="mb-6">
        <p className="text-xs uppercase tracking-widest opacity-60">Local workspace</p>
        <h1 className="mt-2 text-3xl font-semibold">Databases</h1>
        <p className="mt-2 text-sm opacity-70">
          Typed collections and row pages. Local only, not shared or synced.
        </p>
      </header>
      {error && (
        <p role="alert" className="mb-4 rounded-lg border border-red-400 p-3">
          {error}
        </p>
      )}
      <fieldset disabled={busy} className="mb-5 flex min-w-0 flex-wrap items-end gap-3">
        <legend className="sr-only">Choose a collection</legend>
        <label className="grid min-w-0 gap-1">
          Workspace
          <select
            aria-label="Database workspace"
            className={control}
            value={scope}
            onChange={(e) => setScope(e.target.value)}
          >
            <option value="">Choose workspace</option>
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
            const name = window.prompt('Workspace name')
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
          New workspace
        </button>
        <label className="grid min-w-0 gap-1">
          Collection
          <select
            aria-label="Collection"
            className={control}
            value={id}
            onChange={(e) => {
              setDatabase(null)
              setViewId('')
              setOffset(0)
              setId(e.target.value)
            }}
          >
            <option value="">Choose collection</option>
            {collections.map((d) => (
              <option key={d.id} value={d.id}>
                {d.title}
              </option>
            ))}
          </select>
        </label>
        <button
          className={control}
          disabled={!scope}
          onClick={() => {
            const title = window.prompt('Collection name')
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
          New collection
        </button>
      </fieldset>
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
                const title = window.prompt('Collection name', database.title)
                if (title?.trim())
                  void action(async () => {
                    await databaseRequest(`databases/${id}`, scope, 'PATCH', { title })
                    await refreshList()
                  })
              }}
            >
              Rename collection
            </button>
            <a
              className={`${control} underline`}
              href={`/p?pageId=${encodeURIComponent(database.pageId)}`}
            >
              Open collection page
            </a>
          </div>
          <div
            role="tablist"
            aria-label="Database views"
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
            <legend className="sr-only">View actions</legend>
            <button
              className={control}
              onClick={() => {
                const name = window.prompt('View name')
                if (name?.trim())
                  void action(() => viewAction({ action: 'add', name, layout: 'table' }))
              }}
            >
              Add view
            </button>
            <button
              className={control}
              onClick={() => void action(() => viewAction({ action: 'duplicate', id: viewId }))}
            >
              Duplicate view
            </button>
            <button
              className={control}
              onClick={() => {
                const name = window.prompt('View name', view.name)
                if (name?.trim())
                  void action(() => viewAction({ action: 'update', view: { ...view, name } }))
              }}
            >
              Rename view
            </button>
            <button
              className={control}
              disabled={database.views.length === 1}
              onClick={() => {
                if (window.confirm('Delete this view? Rows are kept.'))
                  void action(() => viewAction({ action: 'delete', id: viewId }))
              }}
            >
              Delete view
            </button>
            <label className="flex flex-wrap items-center gap-2">
              Layout
              <select
                aria-label="View layout"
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
                        database.properties.find(
                          (p) =>
                            p.deletedAt === null &&
                            ['select', 'checkbox', 'title'].includes(p.type),
                        )?.id,
                    }),
                  )
                }
              >
                <option value="table">Table</option>
                <option value="board">Board</option>
              </select>
            </label>
          </fieldset>
          <div className="mb-4 flex flex-wrap items-end gap-3">
            <label className="grid min-w-0 flex-1 gap-1">
              Search this collection
              <input
                aria-label="Search this collection"
                dir="auto"
                className={control}
                value={search}
                onChange={(e) => {
                  setSearch(e.target.value)
                  setOffset(0)
                }}
              />
            </label>
            <button
              className={control}
              disabled={busy}
              onClick={() => {
                const title = window.prompt('Row title')
                if (title !== null)
                  void action(async () => {
                    await databaseRequest(`databases/${id}/rows`, scope, 'POST', { title })
                    setOffset(0)
                  })
              }}
            >
              New row
            </button>
          </div>
          <DatabaseTable
            database={database}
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
          <nav aria-label="Row windows" className="my-4 flex flex-wrap items-center gap-3">
            <button
              className={control}
              disabled={busy || offset === 0}
              onClick={() => setOffset(Math.max(0, offset - 100))}
            >
              Previous rows
            </button>
            <span role="status" dir="ltr">
              {result.total ? offset + 1 : 0} to {offset + result.rows.length} of {result.total}
            </span>
            <button
              className={control}
              disabled={busy || result.nextOffset === null}
              onClick={() => setOffset(result.nextOffset!)}
            >
              Next rows
            </button>
          </nav>
          <details className="mt-5 border-t pt-3">
            <summary className="min-h-11 cursor-pointer py-2 font-medium">
              Properties and view settings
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
                Property name
                <input
                  aria-label="Property name"
                  className={control}
                  value={propertyName}
                  onChange={(e) => setPropertyName(e.target.value)}
                  required
                  maxLength={4096}
                />
              </label>
              <label className="grid gap-1">
                Property type
                <select
                  aria-label="Property type"
                  className={control}
                  value={propertyType}
                  onChange={(e) => setPropertyType(e.target.value as PropertyType)}
                >
                  {PROPERTY_TYPES.filter((t) => t !== 'title').map((t) => (
                    <option key={t} value={t}>
                      {t}
                    </option>
                  ))}
                </select>
              </label>
              <button className={`${control} self-end`} disabled={busy}>
                Add property
              </button>
            </form>
            {database.properties.map((p) => (
              <div key={p.id} className="my-2 flex flex-wrap items-center gap-2">
                <span className="min-w-0 break-all" dir="auto">
                  {p.name} ({p.type}){p.deletedAt !== null ? ' (trashed)' : ''}
                </span>
                <button
                  className={control}
                  disabled={busy || p.deletedAt !== null}
                  onClick={() => {
                    const name = window.prompt('Property name', p.name)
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
                  Rename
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
                    {p.deletedAt === null ? 'Trash property' : 'Restore property'}
                  </button>
                )}
                {['select', 'multi_select', 'number'].includes(p.type) && (
                  <button
                    className={control}
                    disabled={busy || p.deletedAt !== null}
                    onClick={() => {
                      const raw = window.prompt(
                        'Property configuration JSON',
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
                    Configure
                  </button>
                )}
              </div>
            ))}
            <label className="mt-4 block">
              View configuration JSON
              <textarea
                aria-label="View configuration JSON"
                className={`${control} mt-2 min-h-48 w-full font-mono text-xs`}
                value={settings}
                onChange={(e) => setSettings(e.target.value)}
              />
            </label>
            <div className="mt-2 flex gap-2">
              <button
                className={control}
                disabled={busy}
                onClick={() =>
                  void action(() =>
                    viewAction({
                      action: 'update',
                      view: { ...view, config: JSON.parse(settings) },
                    }),
                  )
                }
              >
                Save view settings
              </button>
              <button
                className={control}
                onClick={() => setSettings(JSON.stringify(view.config, null, 2))}
              >
                Reset view settings
              </button>
            </div>
            <p className="mt-2 text-xs opacity-70">
              Advanced local configuration: visiblePropertyIds, filter, sorts, groupBy and
              showNewProperties. Invalid changes are rejected without saving.
            </p>
          </details>
        </section>
      ) : (
        <p className="rounded-xl border border-neutral-200 p-6 dark:border-neutral-700">
          Choose or create a collection to begin.
        </p>
      )}
    </main>
  )
}
