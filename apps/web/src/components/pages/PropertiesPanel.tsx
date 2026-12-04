'use client'
import React, { useCallback, useEffect, useState } from 'react'
import {
  PROPERTY_TYPES,
  formatPropertyValue,
  queryForProperty,
  type PropertyRow,
  type PropertyType,
  type PropertyUsage,
} from '@learning-hub/core/note-system/index'
import { noteProperties } from '@/lib/notes-system-api'
import { localDateString } from './DailyNotes'
import { useNotesText } from './useNotesText'
import './pages-lane-catalogs'

interface Props {
  workspaceId: string
  pageId: string
  readOnly: boolean
  classes: string
  /** The page properties changed on the server; the parent refreshes its copy and the tag pane. */
  onChanged: () => void
  /** Ask the search panel to run a query such as `[status:open]`. */
  onSearch: (query: string) => void
  onError: (message: string) => void
}

/** Input type attribute for each property type. Lists and tags are comma separated text. */
const INPUT_TYPE: Record<PropertyType, string> = {
  text: 'text',
  number: 'number',
  checkbox: 'checkbox',
  date: 'date',
  datetime: 'datetime-local',
  list: 'text',
  tags: 'text',
  link: 'url',
}

/**
 * The value a new property starts with. The server refuses an empty number, date or date and
 * time, so those start at 0 and today (local day, read in the click handler, never at render).
 */
function startValue(type: PropertyType): unknown {
  const today = localDateString(new Date())
  if (type === 'number') return 0
  if (type === 'checkbox') return false
  if (type === 'date') return today
  if (type === 'datetime') return `${today}T00:00`
  if (type === 'list' || type === 'tags') return []
  return ''
}

/** Starting text of the editor for a stored value, in the shape the input expects. */
function draftOf(type: PropertyType, value: unknown): string {
  if (type === 'list' || type === 'tags') return Array.isArray(value) ? value.join(', ') : ''
  if (type === 'checkbox') return value === true ? 'true' : 'false'
  return formatPropertyValue(type, value).replace(' ', 'T')
}

/** One row: a typed editor, a save button, a rename field and a remove button. */
function Row({
  row,
  readOnly,
  classes,
  save,
  rename,
  remove,
  search,
}: {
  row: PropertyRow
  readOnly: boolean
  classes: string
  save: (name: string, value: unknown) => Promise<void>
  rename: (from: string, to: string) => Promise<void>
  remove: (name: string) => Promise<void>
  search: (row: PropertyRow) => void
}) {
  const { t } = useNotesText()
  const [draft, setDraft] = useState(() =>
    row.type === 'list' || row.type === 'tags' ? '' : draftOf(row.type, row.value),
  )
  const [name, setName] = useState(row.name)
  // The server copy changed (another save, a rename): the editor starts from it again.
  useEffect(() => {
    setDraft(row.type === 'list' || row.type === 'tags' ? '' : draftOf(row.type, row.value))
    setName(row.name)
  }, [row.type, row.value, row.name])
  const locked = readOnly || row.system
  const isList = row.type === 'list' || row.type === 'tags'
  const items = Array.isArray(row.value) ? row.value.map(String) : []
  const id = `prop-${row.name}`
  return (
    <li className="my-2 border-b pb-2" data-testid={`prop-row-${row.name}`}>
      <div className="flex flex-wrap items-center gap-2">
        <label htmlFor={id} className="min-w-24 text-sm font-medium">
          <bdi>{row.name}</bdi>{' '}
          <span className="opacity-70">({t(`notes.props.type.${row.type}`)})</span>
        </label>
        {row.type === 'checkbox' ? (
          <input
            id={id}
            type="checkbox"
            className="size-6"
            disabled={locked}
            checked={draft === 'true'}
            onChange={(e) => {
              setDraft(String(e.target.checked))
              void save(row.name, e.target.checked)
            }}
          />
        ) : isList ? (
          // List and tags properties are chips: each item has a remove button and one box adds
          // an item (Enter or the add button). Every change is saved at once as a real array.
          <div
            className="flex min-w-0 flex-1 flex-wrap items-center gap-1"
            data-testid={`chips-${row.name}`}
          >
            {items.map((item) => (
              <span key={item} className="inline-flex items-center rounded border px-2 text-sm">
                <bdi>{item}</bdi>
                {!locked && (
                  <button
                    type="button"
                    className="min-h-11 min-w-8 text-sm"
                    aria-label={`${t('notes.props.chipRemove')} ${item}`}
                    onClick={() =>
                      void save(
                        row.name,
                        items.filter((i) => i !== item),
                      )
                    }
                  >
                    <span aria-hidden="true">×</span>
                  </button>
                )}
              </span>
            ))}
            {!locked && (
              <form
                className="flex gap-1"
                onSubmit={(e) => {
                  e.preventDefault()
                  const v = draft.trim()
                  if (!v) return
                  setDraft('')
                  if (!items.includes(v)) void save(row.name, [...items, v])
                }}
              >
                <input
                  id={id}
                  dir="auto"
                  className={`${classes} w-32`}
                  aria-label={t('notes.props.chipAdd')}
                  placeholder={t('notes.props.chipAdd')}
                  value={draft}
                  onChange={(e) => setDraft(e.target.value)}
                />
                <button className={classes} type="submit" disabled={!draft.trim()}>
                  {t('notes.props.chipAdd')}
                </button>
              </form>
            )}
          </div>
        ) : (
          <input
            id={id}
            dir="auto"
            type={INPUT_TYPE[row.type]}
            step={row.type === 'number' ? 'any' : undefined}
            className={`${classes} min-w-0 flex-1`}
            disabled={locked}
            value={draft}
            placeholder={
              row.type === 'list' || row.type === 'tags' ? t('notes.props.list.hint') : ''
            }
            onChange={(e) => setDraft(e.target.value)}
          />
        )}
      </div>
      {row.mismatch && (
        <p role="alert" className="text-sm text-rose-700 dark:text-rose-300">
          {t('notes.props.mismatch')}
        </p>
      )}
      {row.system && <p className="text-sm opacity-70">{t('notes.props.system')}</p>}
      {!locked && (
        <div className="mt-1 flex flex-wrap items-center gap-2">
          {row.type === 'date' && (
            <button
              className={classes}
              onClick={() => void save(row.name, localDateString(new Date()))}
            >
              {t('notes.props.today')}
            </button>
          )}
          {row.type !== 'checkbox' && !isList && (
            <button className={classes} onClick={() => void save(row.name, draft)}>
              {t('notes.props.save')}
            </button>
          )}
          <input
            dir="auto"
            aria-label={t('notes.props.name')}
            className={`${classes} w-40`}
            value={name}
            onChange={(e) => setName(e.target.value)}
          />
          <button
            className={classes}
            disabled={!name.trim() || name === row.name}
            onClick={() => void rename(row.name, name)}
          >
            {t('notes.props.rename')}
          </button>
          <button className={classes} onClick={() => void remove(row.name)}>
            {t('notes.props.remove')}
          </button>
        </div>
      )}
      <button className="min-h-11 text-sm underline" onClick={() => search(row)}>
        {t('notes.props.find')}
      </button>
    </li>
  )
}

/**
 * The typed properties panel of the open note. Each property is edited as its type (text, number,
 * checkbox, date, date and time, list, tags or link); a value that does not fit is refused by the
 * server and shown as an error. Below the rows, "Properties in your notes" lists every name in use
 * with a count, and a name can be given one type for the whole workspace.
 */
export function PropertiesPanel({
  workspaceId,
  pageId,
  readOnly,
  classes,
  onChanged,
  onSearch,
  onError,
}: Props) {
  const { t } = useNotesText()
  const [rows, setRows] = useState<PropertyRow[]>([])
  const [usage, setUsage] = useState<PropertyUsage[]>([])
  const [newName, setNewName] = useState('')
  const [newType, setNewType] = useState<PropertyType>('text')
  const fail = useCallback(
    (e: unknown) => onError(e instanceof Error ? e.message : String(e)),
    [onError],
  )

  const load = useCallback(async () => {
    const [r, o] = await Promise.all([
      noteProperties.forPage(workspaceId, pageId),
      noteProperties.overview(workspaceId),
    ])
    setRows(r.rows)
    setUsage(o.usage)
  }, [workspaceId, pageId])
  useEffect(() => {
    let live = true
    load().catch((e) => live && fail(e))
    return () => {
      live = false
    }
  }, [load, fail])

  async function apply(run: () => Promise<{ rows: PropertyRow[] }>) {
    try {
      const r = await run()
      setRows(r.rows)
      onChanged()
      setUsage((await noteProperties.overview(workspaceId)).usage)
    } catch (e) {
      fail(e)
    }
  }
  function search(row: PropertyRow) {
    const scalar = row.type !== 'list' && row.type !== 'tags' && row.value !== null
    const text = formatPropertyValue(row.type, row.value)
    onSearch(
      queryForProperty('', {
        name: row.name,
        op: scalar && text ? ':' : 'exists',
        value: scalar && text ? text : null,
      }),
    )
  }

  return (
    <section
      aria-label={t('notes.props.title')}
      className="my-4 border-t pt-3"
      data-testid="properties-panel"
    >
      <h2 className="text-sm font-medium">{t('notes.props.title')}</h2>
      {rows.length === 0 && <p className="text-sm opacity-70">{t('notes.props.empty')}</p>}
      <ul className="m-0 list-none p-0">
        {rows.map((row) => (
          <Row
            key={row.name}
            row={row}
            readOnly={readOnly}
            classes={classes}
            save={(n, v) => apply(() => noteProperties.set(workspaceId, pageId, n, v))}
            rename={(a, b) => apply(() => noteProperties.rename(workspaceId, pageId, a, b))}
            remove={(n) => apply(() => noteProperties.remove(workspaceId, pageId, n))}
            search={search}
          />
        ))}
      </ul>
      {!readOnly && (
        <form
          className="my-2 flex flex-wrap items-center gap-2"
          onSubmit={(e) => {
            e.preventDefault()
            const empty = startValue(newType)
            void apply(() => noteProperties.set(workspaceId, pageId, newName, empty, newType)).then(
              () => setNewName(''),
            )
          }}
        >
          <input
            dir="auto"
            aria-label={t('notes.props.name')}
            placeholder={t('notes.props.name')}
            className={`${classes} w-40`}
            value={newName}
            onChange={(e) => setNewName(e.target.value)}
          />
          <select
            aria-label={t('notes.props.type')}
            className={classes}
            value={newType}
            onChange={(e) => setNewType(e.target.value as PropertyType)}
          >
            {PROPERTY_TYPES.map((p) => (
              <option key={p} value={p}>
                {t(`notes.props.type.${p}`)}
              </option>
            ))}
          </select>
          <button className={classes} type="submit" disabled={!newName.trim()}>
            {t('notes.props.add')}
          </button>
        </form>
      )}
      {usage.length > 0 && (
        <details className="mt-2">
          <summary className="min-h-11 cursor-pointer py-2 text-sm">
            {t('notes.props.usage')}
          </summary>
          <ul className="m-0 list-none p-0">
            {usage.map((u) => (
              <li key={u.name} className="flex flex-wrap items-center gap-2 text-sm">
                <bdi className="font-medium">{u.name}</bdi>
                <span className="opacity-70">{u.count}</span>
                <select
                  aria-label={`${t('notes.props.declare')}: ${u.name}`}
                  className={classes}
                  disabled={readOnly}
                  value={u.types[0] ?? 'text'}
                  onChange={(e) =>
                    void noteProperties
                      .declare(workspaceId, u.name, e.target.value as PropertyType)
                      .then(load)
                      .catch(fail)
                  }
                >
                  {PROPERTY_TYPES.map((p) => (
                    <option key={p} value={p}>
                      {t(`notes.props.type.${p}`)}
                    </option>
                  ))}
                </select>
              </li>
            ))}
          </ul>
        </details>
      )}
    </section>
  )
}
