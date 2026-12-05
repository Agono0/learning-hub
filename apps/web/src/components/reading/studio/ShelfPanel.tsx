'use client'

/**
 * The shelf, as a reader can arrange it (spec 18/16 SHE-002, SHE-003, SHE-004, SHE-005; 18/24 CIT-002).
 *
 * The library page lists documents. This panel is where the reader decides what the list *is*: one of
 * five sorts, a filter built from states, collections, formats and an added-on date, collections
 * themselves, a document's state, and its metadata. Every one of those behaviours lives in a core
 * module and this file only calls it — the sort keeps a stable order across pages, a finished book
 * sorts last under progress, a paused document drops out of the pace views, a duplicate collection
 * name is refused after the Arabic fold, and a metadata field the reader emptied stays empty.
 *
 * The sort, the collections and the reader's metadata are device-local: the library row holds a
 * title and a status, and nothing else about how the reader filed it.
 */
import React, { useCallback, useEffect, useMemo, useState } from 'react'
import { Badge, Button, EmptyState, Panel, SelectField, TextField } from '@/ui'
import { readDeviceStorage, writeDeviceStorage } from '@/lib/device-storage'
import { formatAppNumber } from '@/lib/format'
import {
  DEFAULT_SORT,
  pageOf,
  readSortPref,
  sortPrefKey,
  type SortChoice,
  type SortKey,
  type SortableDoc,
} from '@learning-hub/core/reading/sort'
import {
  EMPTY_FILTER,
  activeChips,
  applyFilter,
  clearAll,
  dropMissingTags,
  fromQuery,
  isEmptyFilter,
  toQuery,
  type FilterableDoc,
  type ShelfFilter,
} from '@learning-hub/core/reading/filters'
import {
  COLLECTION_NAME_MAX,
  addDocuments,
  collectionProgress,
  collectionsOf,
  createCollection,
  deleteCollection,
  documentsIn,
  removeDocument,
  type Collection,
  type Membership,
} from '@learning-hub/core/reading/collections'
import {
  META_LIMITS,
  effective,
  emptyMeta,
  resetField,
  setField,
  sourceLabel,
  type DocMetaRecord,
  type MetaField,
  type MetaValue,
} from '@learning-hub/core/reading/meta'
import {
  DEFAULT_STATE,
  inPaceViews,
  onProgress,
  setManually,
  stateChip,
  type ReadingState,
  type StateRecord,
} from '@learning-hub/core/reading/state'
import { useReadingTranslator } from '@/components/reading/reading-locale'
import {
  saveStatus,
  saveTitle,
  useStudioSources,
  type StudioSource,
} from '@/components/reading/studio/use-studio-sources'
import '../reading-lane-catalogs'

const COLLECTIONS_KEY = 'reading.studio.collections'
const META_KEY = 'reading.studio.meta'
const SORT_VIEW = 'studio'
const PAGE_SIZE = 12

const SORT_KEYS: readonly SortKey[] = ['lastRead', 'added', 'title', 'progress', 'size']
const FILTER_STATES: readonly ReadingState[] = ['unread', 'reading', 'finished', 'paused']

interface StoredCollections {
  collections: Collection[]
  memberships: Membership[]
}

function readCollections(): StoredCollections {
  const raw = readDeviceStorage(COLLECTIONS_KEY)
  if (raw === null) return { collections: [], memberships: [] }
  try {
    const parsed = JSON.parse(raw) as Partial<StoredCollections>
    return {
      collections: Array.isArray(parsed.collections) ? parsed.collections : [],
      memberships: Array.isArray(parsed.memberships) ? parsed.memberships : [],
    }
  } catch {
    return { collections: [], memberships: [] }
  }
}

function readMeta(): Record<string, DocMetaRecord> {
  const raw = readDeviceStorage(META_KEY)
  if (raw === null) return {}
  try {
    const parsed = JSON.parse(raw) as Record<string, DocMetaRecord>
    return parsed !== null && typeof parsed === 'object' ? parsed : {}
  } catch {
    return {}
  }
}

/** The state a source is in: the reader's pause first, then the library's own status. */
function stateOf(source: StudioSource): StateRecord {
  if (source.paused) return { state: 'paused', source: 'manual' }
  if (source.status === 'done') return { state: 'finished', source: 'auto' }
  if (source.status === 'reading') return { state: 'reading', source: 'auto' }
  // A stored position past the first page is progress, which is what moves an unread document.
  return onProgress(DEFAULT_STATE, {
    page: source.percent > 0 ? 2 : 1,
    pages: 100,
    percent: source.percent,
  }).next
}

const STATUS_OF: Record<ReadingState, string> = {
  unread: 'queued',
  reading: 'reading',
  finished: 'done',
  paused: 'reading',
}

export function ShelfPanel({ className }: { className?: string }) {
  const { t } = useReadingTranslator()
  const { sources, loading, error, reload, patch } = useStudioSources()
  const [choice, setChoice] = useState<SortChoice>(DEFAULT_SORT)
  const [filter, setFilter] = useState<ShelfFilter>(EMPTY_FILTER)
  const [droppedTags, setDroppedTags] = useState<string[]>([])
  const [cursor, setCursor] = useState<string | null>(null)
  const [stored, setStored] = useState<StoredCollections>({ collections: [], memberships: [] })
  const [meta, setMeta] = useState<Record<string, DocMetaRecord>>({})
  const [newName, setNewName] = useState('')
  const [collectionError, setCollectionError] = useState<'empty' | 'duplicate' | null>(null)
  const [selected, setSelected] = useState<string | null>(null)
  const [notice, setNotice] = useState<string | null>(null)

  useEffect(() => {
    setChoice(
      readSortPref(
        { [sortPrefKey(SORT_VIEW)]: readDeviceStorage(sortPrefKey(SORT_VIEW)) ?? '' },
        SORT_VIEW,
      ),
    )
    setStored(readCollections())
    setMeta(readMeta())
    // A link that carries a filter is the same filter a reload should keep (SHE-004).
    if (typeof window !== 'undefined' && window.location.search !== '') {
      const fromUrl = fromQuery(window.location.search)
      // No source carries a tag yet, so a tag in the address is one this library no longer has.
      const cleaned = dropMissingTags(fromUrl, [])
      setFilter(cleaned.filter)
      setDroppedTags(cleaned.dropped)
    }
  }, [])

  const persistChoice = useCallback((next: SortChoice) => {
    setChoice(next)
    setCursor(null)
    writeDeviceStorage(sortPrefKey(SORT_VIEW), `sort=${next.key}&dir=${next.dir}`)
  }, [])

  const persistFilter = useCallback((next: ShelfFilter) => {
    setFilter(next)
    setCursor(null)
    if (typeof window === 'undefined') return
    const query = toQuery(next)
    const url = `${window.location.pathname}${query === '' ? '' : `?${query}`}`
    window.history.replaceState(null, '', url)
  }, [])

  const saveCollections = useCallback((next: StoredCollections) => {
    setStored(next)
    writeDeviceStorage(COLLECTIONS_KEY, JSON.stringify(next))
  }, [])

  const saveMetaState = useCallback((next: Record<string, DocMetaRecord>) => {
    setMeta(next)
    writeDeviceStorage(META_KEY, JSON.stringify(next))
  }, [])

  const docs = useMemo(() => {
    const filterable: FilterableDoc[] = sources.map((source) => ({
      id: source.id,
      state: stateOf(source).state,
      collections: collectionsOf(stored.memberships, source.id),
      format: source.kind,
      tags: [],
      addedAt: source.addedAt,
    }))
    const allowed = new Set(applyFilter(filterable, filter).map((doc) => doc.id))
    const sortable: SortableDoc[] = sources
      .filter((source) => allowed.has(source.id))
      .map((source) => ({
        id: source.id,
        title: source.title,
        addedAt: source.addedAt,
        lastReadAt: source.lastReadAt,
        percent: source.percent,
        finished: stateOf(source).state === 'finished',
        wordCount: source.wordCount,
      }))
    return sortable
  }, [sources, filter, stored.memberships])

  const page = useMemo(
    () => pageOf(docs, choice, { cursor, limit: PAGE_SIZE }),
    [docs, choice, cursor],
  )
  const byId = useMemo(() => new Map(sources.map((source) => [source.id, source])), [sources])
  const chips = activeChips(filter)
  const formats = useMemo(
    () => [...new Set(sources.map((source) => source.kind))].sort(),
    [sources],
  )

  const moveState = async (source: StudioSource, state: ReadingState) => {
    const current = stateOf(source)
    const transition = setManually(current, state)
    const status = STATUS_OF[transition.next.state]
    const saved = await saveStatus(source.numericId, status)
    if (!saved) {
      setNotice(t('l6d.shelf.saveFailed'))
      return
    }
    patch(source.id, {
      status,
      paused: transition.next.state === 'paused',
    })
    setNotice(t('l6d.shelf.stateSaved'))
  }

  const finish = async (source: StudioSource) => {
    const current = stateOf(source)
    const transition = onProgress(current, { page: 100, pages: 100, percent: 100 })
    const saved = await saveStatus(source.numericId, STATUS_OF[transition.next.state])
    if (!saved) {
      setNotice(t('l6d.shelf.saveFailed'))
      return
    }
    patch(source.id, { status: STATUS_OF[transition.next.state], percent: 100, paused: false })
    setNotice(t('l6d.shelf.stateSaved'))
  }

  const createNewCollection = () => {
    const result = createCollection(stored.collections, {
      name: newName,
      createdAt: new Date().toISOString(),
      id: `col-${Date.now().toString(36)}`,
    })
    if (!result.ok) {
      setCollectionError(result.reason)
      return
    }
    setCollectionError(null)
    setNewName('')
    saveCollections({ collections: result.collections, memberships: stored.memberships })
  }

  const putInCollection = (collectionId: string, documentId: string) => {
    saveCollections({
      collections: stored.collections,
      memberships: addDocuments(
        stored.memberships,
        collectionId,
        [documentId],
        new Date().toISOString(),
      ),
    })
  }

  const takeOutOfCollection = (collectionId: string, documentId: string) => {
    saveCollections({
      collections: stored.collections,
      memberships: removeDocument(stored.memberships, collectionId, documentId),
    })
  }

  const removeCollection = (collectionId: string) => {
    // Deleting a collection keeps its documents; the module's default is the one that loses no work.
    const result = deleteCollection(stored.collections, stored.memberships, collectionId)
    saveCollections({ collections: result.collections, memberships: result.memberships })
  }

  const selectedSource = selected === null ? null : (byId.get(selected) ?? null)
  const record = selectedSource === null ? emptyMeta() : (meta[selectedSource.id] ?? emptyMeta())
  const fromFile: Record<MetaField, MetaValue> = {
    title: { value: selectedSource?.title ?? null, source: 'file' },
    author: { value: null, source: 'file' },
    year: { value: null, source: 'file' },
  }

  const editField = (field: MetaField, raw: string) => {
    if (selectedSource === null) return
    const next = setField(record, field, raw)
    saveMetaState({ ...meta, [selectedSource.id]: next })
  }

  const saveMetaTitle = async () => {
    if (selectedSource === null) return
    const title = effective(record, 'title')
    if (title === null) {
      setNotice(t('l6d.shelf.titleRequired'))
      return
    }
    const saved = await saveTitle(selectedSource.numericId, title)
    if (!saved) {
      setNotice(t('l6d.shelf.saveFailed'))
      return
    }
    patch(selectedSource.id, { title })
    setNotice(t('l6d.shelf.titleSaved'))
  }

  const resetMeta = (field: MetaField) => {
    if (selectedSource === null) return
    saveMetaState({ ...meta, [selectedSource.id]: resetField(record, field, fromFile[field]) })
  }

  return (
    <Panel className={className} title={t('l6d.shelf.title')} data-testid="shelf-panel">
      <p className="text-xs text-tertiary">{t('l6d.shelf.note')}</p>

      {error ? (
        <div className="space-y-2">
          <p className="text-sm text-status-danger-text" role="alert">
            {t('l6d.shelf.loadError')}
          </p>
          <Button variant="ghost" onClick={reload}>
            {t('l6b.progress.retry')}
          </Button>
        </div>
      ) : null}

      <div className="flex flex-wrap items-end gap-3">
        <SelectField
          label={t('l6b.progress.sortLabel')}
          value={choice.key}
          onChange={(event) => persistChoice({ ...choice, key: event.target.value as SortKey })}
          className="w-40"
        >
          {SORT_KEYS.map((key) => (
            <option key={key} value={key}>
              {t(`l6.shelf.sort.${key}`)}
            </option>
          ))}
        </SelectField>
        <Button
          variant="ghost"
          aria-pressed={choice.dir === 'asc'}
          onClick={() => persistChoice({ ...choice, dir: choice.dir === 'asc' ? 'desc' : 'asc' })}
        >
          {choice.dir === 'asc' ? t('l6d.shelf.asc') : t('l6d.shelf.desc')}
        </Button>
        <SelectField
          label={t('l6d.shelf.format')}
          value={filter.formats[0] ?? ''}
          onChange={(event) =>
            persistFilter({
              ...filter,
              formats: event.target.value === '' ? [] : [event.target.value],
            })
          }
          className="w-40"
        >
          <option value="">{t('l6d.shelf.anyFormat')}</option>
          {formats.map((format) => (
            <option key={format} value={format}>
              {format}
            </option>
          ))}
        </SelectField>
        <TextField
          label={t('l6d.shelf.addedSince')}
          type="date"
          value={filter.from ?? ''}
          onChange={(event) =>
            persistFilter({
              ...filter,
              from: event.target.value === '' ? null : event.target.value,
            })
          }
          className="w-40"
        />
      </div>

      <div
        className="grid grid-cols-2 gap-1 sm:flex sm:flex-wrap sm:gap-2"
        role="group"
        aria-label={t('l6d.shelf.stateFilter')}
      >
        {FILTER_STATES.map((state) => {
          const on = filter.states.includes(state)
          return (
            <Button
              key={state}
              variant={on ? 'primary' : 'ghost'}
              aria-pressed={on}
              onClick={() =>
                persistFilter({
                  ...filter,
                  states: on
                    ? filter.states.filter((value) => value !== state)
                    : [...filter.states, state],
                })
              }
            >
              {t(`l6.shelf.state.${state}`)}
            </Button>
          )
        })}
      </div>

      {chips.length > 0 ? (
        <div className="flex flex-wrap items-center gap-2" data-testid="shelf-chips">
          {chips.map((chip) => (
            <span
              key={`${chip.kind}:${chip.value}`}
              className="rounded-full border border-neutral-200 px-2 py-1 text-xs dark:border-(--hub-border)"
            >
              {chip.labelKey === null ? chip.label : t(chip.labelKey)}
              <button
                type="button"
                className="ms-2 text-tertiary"
                aria-label={`${t('l6d.shelf.removeFilter')}: ${chip.label}`}
                onClick={() =>
                  persistFilter(
                    chip.kind === 'state'
                      ? { ...filter, states: filter.states.filter((v) => v !== chip.value) }
                      : chip.kind === 'format'
                        ? { ...filter, formats: filter.formats.filter((v) => v !== chip.value) }
                        : chip.kind === 'collection'
                          ? {
                              ...filter,
                              collections: filter.collections.filter((v) => v !== chip.value),
                            }
                          : chip.kind === 'from'
                            ? { ...filter, from: null }
                            : { ...filter, tags: filter.tags.filter((v) => v !== chip.value) },
                  )
                }
              >
                ×
              </button>
            </span>
          ))}
          <Button variant="ghost" onClick={() => persistFilter(clearAll())}>
            {t('l6.shelf.filter.clearAll')}
          </Button>
        </div>
      ) : null}

      {droppedTags.length > 0 ? (
        <p className="text-xs text-tertiary">
          {t('l6.shelf.tag.dropped', { tags: droppedTags.join(', ') })}
        </p>
      ) : null}

      <section aria-label={t('l6d.shelf.collections')} className="space-y-2">
        <div className="flex flex-wrap items-end gap-2">
          <TextField
            label={t('l6d.shelf.newCollection')}
            value={newName}
            maxLength={COLLECTION_NAME_MAX}
            onChange={(event) => {
              setNewName(event.target.value)
              setCollectionError(null)
            }}
            className="w-56"
          />
          <Button onClick={createNewCollection} disabled={newName.trim() === ''}>
            {t('l6d.shelf.create')}
          </Button>
        </div>
        {collectionError === 'duplicate' ? (
          <p className="text-xs text-status-danger-text" role="alert">
            {t('l6d.shelf.collectionDuplicate')}
          </p>
        ) : null}
        {stored.collections.length === 0 ? (
          <p className="text-xs text-tertiary">{t('l6d.shelf.noCollections')}</p>
        ) : (
          <ul className="space-y-1">
            {stored.collections.map((collection) => {
              const progress = collectionProgress(
                stored.memberships,
                collection.id,
                sources.map((source) => ({ id: source.id, percent: source.percent })),
              )
              return (
                <li
                  key={collection.id}
                  className="flex flex-wrap items-center gap-2 rounded-lg border border-neutral-200 px-2 py-1 text-xs dark:border-(--hub-border)"
                >
                  <span dir="auto" className="font-medium">
                    {collection.name}
                  </span>
                  <span className="text-tertiary">
                    {t('l6d.shelf.collectionProgress', {
                      count: String(progress.count),
                      percent: String(progress.percent),
                    })}
                  </span>
                  <span className="text-tertiary">
                    {documentsIn(stored.memberships, collection.id).length}
                  </span>
                  {selectedSource !== null ? (
                    <Button
                      variant="ghost"
                      onClick={() => putInCollection(collection.id, selectedSource.id)}
                    >
                      {t('l6d.shelf.addSelected')}
                    </Button>
                  ) : null}
                  <Button variant="ghost" onClick={() => removeCollection(collection.id)}>
                    {t('l6d.shelf.deleteCollection')}
                  </Button>
                </li>
              )
            })}
          </ul>
        )}
      </section>

      {loading ? <p className="text-xs text-tertiary">{t('l6b.progress.loading')}</p> : null}

      {!loading && docs.length === 0 ? (
        <EmptyState title={t('l6.shelf.filter.empty')} description={t('l6d.shelf.emptyNote')} />
      ) : (
        <ul className="space-y-1" data-testid="shelf-rows">
          {page.rows.map((doc) => {
            const source = byId.get(doc.id)
            if (source === undefined) return null
            const stateRec = stateOf(source)
            const chip = stateChip(stateRec.state)
            return (
              <li
                key={doc.id}
                className={`grid justify-items-start gap-1 rounded-lg border px-2 py-1 text-sm sm:flex sm:flex-wrap sm:items-center sm:gap-2 ${
                  selected === doc.id
                    ? 'border-(--hub-accent)'
                    : 'border-neutral-200 dark:border-(--hub-border)'
                }`}
              >
                <span className="min-w-0 truncate sm:flex-1" title={source.title}>
                  {source.title}
                </span>
                <Badge>{source.kind}</Badge>
                <span className="text-xs text-tertiary" title={t(chip.wordKey)}>
                  {chip.shape === 'check'
                    ? '✓'
                    : chip.shape === 'pause'
                      ? '❚❚'
                      : chip.shape === 'half'
                        ? '◐'
                        : '○'}{' '}
                  {t(chip.wordKey)}
                </span>
                <span className="text-xs text-tertiary">
                  {formatAppNumber(Math.round(source.percent))}%
                </span>
                {!inPaceViews(stateRec) ? (
                  <span className="text-xs text-tertiary">{t('l6d.shelf.outOfPace')}</span>
                ) : null}
                {collectionsOf(stored.memberships, source.id).map((id) => {
                  const collection = stored.collections.find((entry) => entry.id === id)
                  if (collection === undefined) return null
                  return (
                    <span
                      key={id}
                      className="rounded-full bg-black/5 px-2 text-xs dark:bg-white/10"
                    >
                      {collection.name}
                      <button
                        type="button"
                        className="ms-1 text-tertiary"
                        aria-label={`${t('l6d.shelf.removeFromCollection')}: ${collection.name}`}
                        onClick={() => takeOutOfCollection(id, source.id)}
                      >
                        ×
                      </button>
                    </span>
                  )
                })}
                <span className="flex flex-wrap items-center gap-1 sm:w-auto">
                  <Button variant="ghost" onClick={() => setSelected(doc.id)}>
                    {t('l6d.shelf.details')}
                  </Button>
                  <Button variant="ghost" onClick={() => void finish(source)}>
                    {t('l6b.progress.markFinished')}
                  </Button>
                  <Button
                    variant="ghost"
                    aria-pressed={stateRec.state === 'paused'}
                    onClick={() =>
                      void moveState(source, stateRec.state === 'paused' ? 'reading' : 'paused')
                    }
                  >
                    {stateRec.state === 'paused' ? t('l6d.shelf.resume') : t('l6d.shelf.pause')}
                  </Button>
                </span>
              </li>
            )
          })}
        </ul>
      )}

      {page.nextCursor !== null ? (
        <Button variant="ghost" onClick={() => setCursor(page.nextCursor)}>
          {t('l6d.shelf.more')}
        </Button>
      ) : null}

      {selectedSource !== null ? (
        <section aria-label={t('l6d.shelf.meta')} className="space-y-2" data-testid="shelf-meta">
          <h3 className="text-sm font-medium">{t('l6d.shelf.meta')}</h3>
          <p className="text-xs text-tertiary">{t('l6d.shelf.metaNote')}</p>
          {(['title', 'author', 'year'] as MetaField[]).map((field) => {
            const value = record[field]
            const label = sourceLabel(value)
            return (
              <div key={field} className="flex flex-wrap items-end gap-2">
                <TextField
                  label={t(`l6d.shelf.field.${field}`)}
                  value={value.value ?? ''}
                  maxLength={META_LIMITS[field]}
                  onChange={(event) => editField(field, event.target.value)}
                  className="w-64"
                  hint={label === null ? undefined : t(label)}
                />
                <Button variant="ghost" onClick={() => resetMeta(field)}>
                  {t('l6d.shelf.resetField')}
                </Button>
              </div>
            )
          })}
          <Button onClick={() => void saveMetaTitle()}>{t('l6d.shelf.saveTitle')}</Button>
        </section>
      ) : null}

      {notice !== null ? (
        <p className="text-xs text-tertiary" role="status">
          {notice}
        </p>
      ) : null}
    </Panel>
  )
}
