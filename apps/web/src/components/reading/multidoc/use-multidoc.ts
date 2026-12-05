'use client'

/**
 * The state of side-by-side reading on this device (spec 18/62, WDW-001, WDW-002, WDW-005, WDW-006).
 *
 * Two panes, a link between them, tabs and the pairs the reader keeps are all per-device state: the
 * spec gives them no table and no API, and a window layout that follows a reader to another machine
 * is not what "per device" means. Everything here goes through the same storage helper the rest of
 * the reading surfaces use, so a blocked write is reported once rather than thrown.
 *
 * The core modules own the rules (open, swap, close, link, restore, tabs); this hook only stores
 * what they return and hands it back on the next launch.
 */
import { useCallback, useEffect, useMemo, useRef, useState } from 'react'
import { readDeviceStorage, writeDeviceStorage } from '@/lib/device-storage'
import {
  closePane,
  closeOtherTabs,
  closeTab,
  emptySplit,
  focusPane,
  loadWindowState,
  openPane,
  openTab,
  rememberPair,
  reorderTab,
  restoreTabs,
  restoreWindow,
  saveWindowState,
  scrollPane,
  swapPanes,
  toggleLink,
  LINK_DEFAULT,
  type DocumentPair,
  type LinkState,
  type SavedWindowState,
  type Side,
  type SplitState,
  type Tab,
  type TabsState,
} from '@learning-hub/core/multidoc'

const WINDOW_KEY = 'reading.multidoc.window.v1'
const TABS_KEY = 'reading.multidoc.tabs.v1'
const PAIRS_KEY = 'reading.multidoc.pairs.v1'
const PERCENT_KEY = 'reading.multidoc.percent'
const DEVICE_KEY = 'reading.multidoc.device'

const NO_TABS: TabsState = { tabs: [], activeId: null }

function readJson<T>(key: string, fallback: T): T {
  const raw = readDeviceStorage(key)
  if (raw === null) return fallback
  try {
    return JSON.parse(raw) as T
  } catch {
    return fallback
  }
}

function deviceId(): string {
  const stored = readDeviceStorage(DEVICE_KEY)
  if (stored !== null && stored !== '') return stored
  const created = `device-${Math.random().toString(36).slice(2, 10)}`
  writeDeviceStorage(DEVICE_KEY, created)
  return created
}

export interface MultidocApi {
  split: SplitState
  link: LinkState
  tabs: TabsState
  pairs: DocumentPair[]
  /** Divider position, in percent, kept between 25 and 75. */
  percent: number
  /** A pane that pointed at a document which is gone, so the screen can say so once. */
  dropped: Side[]
  open(documentId: string): void
  swap(): void
  close(side: Side): void
  focus(side: Side): void
  scroll(side: Side, ratio: number): void
  setPercent(next: number): void
  cycleLink(): void
  nudgeOffset(delta: number): void
  keepPair(pair: DocumentPair): void
  reopenPair(pair: DocumentPair): void
  openInTab(tab: Tab): void
  closeTabById(documentId: string): void
  closeOthers(documentId: string): void
  moveTab(documentId: string, toIndex: number): void
  reset(): void
}

export function useMultidoc(existingDocumentIds: string[]): MultidocApi {
  const [split, setSplit] = useState<SplitState>(emptySplit)
  const [link, setLink] = useState<LinkState>(LINK_DEFAULT)
  const [tabs, setTabs] = useState<TabsState>(NO_TABS)
  const [pairs, setPairs] = useState<DocumentPair[]>([])
  const [percent, setPercentState] = useState(50)
  const [dropped, setDropped] = useState<Side[]>([])
  const idRef = useRef<string>('')
  const hydrated = useRef(false)

  // Restore once, and only against documents that still exist: a layout that points at a deleted
  // document opens the one that is left, and says which one went missing.
  useEffect(() => {
    if (hydrated.current || existingDocumentIds.length === 0) return
    hydrated.current = true
    idRef.current = deviceId()
    const windows = readJson<SavedWindowState[]>(WINDOW_KEY, [])
    const saved = loadWindowState(windows, idRef.current)
    setTabs(restoreTabs(readJson<TabsState>(TABS_KEY, NO_TABS), existingDocumentIds))
    setPairs(readJson<DocumentPair[]>(PAIRS_KEY, []))
    const storedPercent = Number(readDeviceStorage(PERCENT_KEY) ?? '')
    if (Number.isFinite(storedPercent) && storedPercent > 0)
      setPercentState(clampPercent(storedPercent))
    if (saved === null) return
    const restored = restoreWindow(saved, existingDocumentIds)
    setSplit(restored.split)
    setLink({ mode: restored.linkMode, offset: 0 })
    setDropped(restored.droppedSides)
  }, [existingDocumentIds])

  // One saved window per device, written on every change so a restart lands where the reader was.
  useEffect(() => {
    if (!hydrated.current) return
    const id = idRef.current
    if (id === '') return
    const windows = readJson<SavedWindowState[]>(WINDOW_KEY, [])
    const next = saveWindowState(
      windows,
      { deviceId: id, split, linkMode: link.mode },
      new Date().toISOString(),
    )
    writeDeviceStorage(WINDOW_KEY, JSON.stringify(next))
    writeDeviceStorage(PERCENT_KEY, String(percent))
  }, [split, link, percent])

  useEffect(() => {
    if (!hydrated.current) return
    writeDeviceStorage(TABS_KEY, JSON.stringify(tabs))
  }, [tabs])

  useEffect(() => {
    if (!hydrated.current) return
    writeDeviceStorage(PAIRS_KEY, JSON.stringify(pairs))
  }, [pairs])

  const api = useMemo<MultidocApi>(
    () => ({
      split,
      link,
      tabs,
      pairs,
      percent,
      dropped,
      open: (documentId) => setSplit((current) => openPane(current, documentId)),
      swap: () => setSplit((current) => swapPanes(current)),
      close: (side) => setSplit((current) => closePane(current, side)),
      focus: (side) => setSplit((current) => focusPane(current, side)),
      scroll: (side, ratio) => setSplit((current) => scrollPane(current, side, ratio)),
      setPercent: (next) => setPercentState(clampPercent(next)),
      cycleLink: () => setLink((current) => toggleLink(current)),
      nudgeOffset: (delta) =>
        setLink((current) => ({
          ...current,
          offset: Math.max(-1, Math.min(1, current.offset + delta)),
        })),
      keepPair: (pair) => setPairs((current) => rememberPair(current, pair)),
      reopenPair: (pair) =>
        setSplit((current) => {
          const left = openPane({ ...current, left: null }, pair.left)
          return openPane({ ...left, focused: 'right' }, pair.right)
        }),
      openInTab: (tab) => setTabs((current) => openTab(current, tab)),
      closeTabById: (documentId) => setTabs((current) => closeTab(current, documentId)),
      closeOthers: (documentId) => setTabs((current) => closeOtherTabs(current, documentId)),
      moveTab: (documentId, toIndex) =>
        setTabs((current) => reorderTab(current, documentId, toIndex)),
      reset: () => {
        setSplit(emptySplit())
        setLink(LINK_DEFAULT)
        setDropped([])
        setPercentState(50)
      },
    }),
    [split, link, tabs, pairs, percent, dropped],
  )

  return api
}

/** WDW-008 rule 2: the divider never leaves the middle half of the screen. */
export function clampPercent(value: number): number {
  if (!Number.isFinite(value)) return 50
  return Math.min(75, Math.max(25, value))
}

/** WDW-008 rule 2: arrow keys move the divider by five percent, Home and End jump to the edges. */
export function dividerStep(key: string, current: number): number | null {
  if (key === 'ArrowLeft') return clampPercent(current - 5)
  if (key === 'ArrowRight') return clampPercent(current + 5)
  if (key === 'Home') return 25
  if (key === 'End') return 75
  return null
}
