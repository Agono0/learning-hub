'use client'

/**
 * The reading lists a reader keeps on this device (spec 18/50 RLE-001, RLE-003, RLE-007).
 *
 * The spec is explicit that a list has no table and no API: it is a title, a note and documents in
 * an order the reader chose, kept locally and exported when it leaves the device. So this is device
 * storage, the same place the studio keeps its shelf preferences, and the export panel is the only
 * way a list travels.
 *
 * Two devices: the later list wins whole, because an order is one value and interleaving two orders
 * invents a third. That rule lives in the core module and is applied here when a stored copy is
 * merged with one already in memory.
 */
import { useCallback, useEffect, useMemo, useState } from 'react'
import { readDeviceStorage, writeDeviceStorage } from '@/lib/device-storage'
import {
  addItem,
  createList,
  mergeLists,
  removeItem,
  reorder,
  setItemNote,
  type ReadingList,
} from '@learning-hub/core/lists/create'
import { setDue, todayKey, type DueEntry } from '@learning-hub/core/lists/due'
import { saveView, type ListView } from '@learning-hub/core/lists/views'

const KEY = 'reading.lists.v1'
const PINNED_KEY = 'reading.lists.pinned'
const SKIPPED_KEY = 'reading.lists.skipped'

export interface ListsState {
  lists: ReadingList[]
  due: DueEntry[]
  views: ListView[]
  pinned: string[]
  skipped: string[]
}

const EMPTY: ListsState = { lists: [], due: [], views: [], pinned: [], skipped: [] }

function load(): ListsState {
  const raw = readDeviceStorage(KEY)
  if (raw === null) return EMPTY
  try {
    const parsed = JSON.parse(raw) as Partial<ListsState>
    return {
      lists: Array.isArray(parsed.lists) ? (parsed.lists as ReadingList[]) : [],
      due: Array.isArray(parsed.due) ? (parsed.due as DueEntry[]) : [],
      views: Array.isArray(parsed.views) ? (parsed.views as ListView[]) : [],
      pinned: readIds(PINNED_KEY),
      skipped: readIds(SKIPPED_KEY),
    }
  } catch {
    return EMPTY
  }
}

function readIds(key: string): string[] {
  const raw = readDeviceStorage(key)
  if (raw === null) return []
  try {
    const value: unknown = JSON.parse(raw)
    return Array.isArray(value) ? value.filter((id): id is string => typeof id === 'string') : []
  } catch {
    return []
  }
}

export interface ListsApi {
  state: ListsState
  /** The reader's own day, which is what a due day is measured in. */
  today: string
  create(title: string, notes?: string): string | null
  rename(id: string, title: string, notes: string): void
  remove(id: string): void
  add(listId: string, docId: string): void
  take(listId: string, docId: string): void
  move(listId: string, docId: string, toIndex: number): void
  note(listId: string, docId: string, text: string): void
  setDay(listId: string, docId: string | null, dayKey: string | null): void
  keepView(view: ListView): void
  dropView(id: string): void
  pin(docId: string, on: boolean): void
  skip(docId: string, on: boolean): void
  /** Merge a list that arrived from somewhere else: the later one wins whole. */
  adopt(incoming: ReadingList): void
  /** Put a whole state in place, which is what importing a state file does. */
  replaceAll(next: ListsState): void
}

export function useLists(): ListsApi {
  const [state, setState] = useState<ListsState>(EMPTY)
  const [today, setToday] = useState('')

  useEffect(() => {
    setState(load())
    const zone = Intl.DateTimeFormat().resolvedOptions().timeZone || 'UTC'
    setToday(todayKey(new Date(), zone))
  }, [])

  const commit = useCallback((next: ListsState) => {
    setState(next)
    writeDeviceStorage(KEY, JSON.stringify({ lists: next.lists, due: next.due, views: next.views }))
    writeDeviceStorage(PINNED_KEY, JSON.stringify(next.pinned))
    writeDeviceStorage(SKIPPED_KEY, JSON.stringify(next.skipped))
  }, [])

  const api = useMemo<ListsApi>(
    () => ({
      state,
      today,
      create: (title, notes = '') => {
        const trimmed = title.trim()
        if (trimmed === '') return null
        const id = `list-${Date.now().toString(36)}`
        const list = createList(id, trimmed, notes)
        commit({ ...state, lists: [...state.lists, list] })
        return id
      },
      rename: (id, title, notes) => {
        const trimmed = title.trim()
        if (trimmed === '') return
        commit({
          ...state,
          lists: state.lists.map((list) =>
            list.id === id
              ? {
                  ...list,
                  title: trimmed,
                  notes: notes.trim(),
                  updatedAt: new Date().toISOString(),
                }
              : list,
          ),
        })
      },
      remove: (id) =>
        commit({
          ...state,
          lists: state.lists.filter((list) => list.id !== id),
          due: state.due.filter((entry) => entry.listId !== id),
          views: state.views.filter((view) => !(view.kind === 'list' && view.value === id)),
        }),
      add: (listId, docId) =>
        commit({
          ...state,
          lists: state.lists.map((list) => (list.id === listId ? addItem(list, docId) : list)),
        }),
      take: (listId, docId) =>
        commit({
          ...state,
          lists: state.lists.map((list) => (list.id === listId ? removeItem(list, docId) : list)),
        }),
      move: (listId, docId, toIndex) =>
        commit({
          ...state,
          lists: state.lists.map((list) =>
            list.id === listId ? reorder(list, docId, toIndex) : list,
          ),
        }),
      note: (listId, docId, text) =>
        commit({
          ...state,
          lists: state.lists.map((list) =>
            list.id === listId ? setItemNote(list, docId, text) : list,
          ),
        }),
      setDay: (listId, docId, dayKey) =>
        commit({ ...state, due: setDue(state.due, listId, docId, dayKey) }),
      keepView: (view) => commit({ ...state, views: saveView(state.views, view) }),
      dropView: (id) => commit({ ...state, views: state.views.filter((view) => view.id !== id) }),
      pin: (docId, on) =>
        commit({
          ...state,
          pinned: on
            ? [...new Set([...state.pinned, docId])]
            : state.pinned.filter((id) => id !== docId),
        }),
      skip: (docId, on) =>
        commit({
          ...state,
          skipped: on
            ? [...new Set([...state.skipped, docId])]
            : state.skipped.filter((id) => id !== docId),
        }),
      replaceAll: (next) => commit(next),
      adopt: (incoming) =>
        commit({
          ...state,
          lists: state.lists.some((list) => list.id === incoming.id)
            ? state.lists.map((list) =>
                list.id === incoming.id ? mergeLists(list, incoming) : list,
              )
            : [...state.lists, incoming],
        }),
    }),
    [state, today, commit],
  )

  return api
}
