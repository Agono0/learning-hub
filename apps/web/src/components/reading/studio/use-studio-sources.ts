'use client'

/**
 * The reader's own shelf, as the studio panels see it (spec 18/16 SHE-001).
 *
 * One fetch, one shape. `/api/reading?limit=100` answers the source library, and every panel in
 * this folder reads the same mapped rows rather than each one inventing its own view of a source:
 * a title, how far the reader got, when it was added and when it was last opened. `percent` is the
 * stored reading position, `status` is the library's own word for a document (queued, reading,
 * done), and `paused` is device-local because the library has no column for it — a pause is the
 * reader's own choice (state.ts), so it lives where the reader made it.
 */
import { sharedRead } from '@/lib/shared-read'
import {
  createContext,
  createElement,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useState,
} from 'react'
import type { ReactNode } from 'react'
import { apiGet, apiSend } from '@/lib/transport'
import { readDeviceStorage, writeDeviceStorage } from '@/lib/device-storage'

/** One row of `sources`, as the API returns it. */
export interface SourceRow {
  id: number
  kind: string
  title: string
  url: string | null
  content: string
  priority: number
  position: number
  positionWord: number | null
  status: string
  addedAt: string
  lastReadAt: string | null
}

/** What a panel needs from a source, computed once. */
export interface StudioSource {
  id: string
  numericId: number
  title: string
  kind: string
  url: string | null
  /** Share of the document read, 0 to 100. */
  percent: number
  status: string
  addedAt: string
  lastReadAt: string | null
  wordCount: number
  /** Device-local pause, the reader's own choice (SHE-003). */
  paused: boolean
}

const PAUSED_KEY = 'reading.studio.paused'

function readPaused(): string[] {
  const raw = readDeviceStorage(PAUSED_KEY)
  if (raw === null) return []
  try {
    const value: unknown = JSON.parse(raw)
    return Array.isArray(value) ? value.filter((id): id is string => typeof id === 'string') : []
  } catch {
    return []
  }
}

export function writePaused(ids: readonly string[]): void {
  writeDeviceStorage(PAUSED_KEY, JSON.stringify(ids))
}

/** Count words without splitting a megabyte of text into an array twice. */
export function countWords(text: string): number {
  let words = 0
  let inWord = false
  for (let i = 0; i < text.length; i += 1) {
    const code = text.charCodeAt(i)
    const space = code === 32 || code === 9 || code === 10 || code === 13
    if (space) inWord = false
    else if (!inWord) {
      inWord = true
      words += 1
    }
  }
  return words
}

export function toStudioSource(row: SourceRow, paused: readonly string[]): StudioSource {
  return {
    id: String(row.id),
    numericId: row.id,
    title: row.title,
    kind: row.kind,
    url: row.url,
    percent: Math.min(100, Math.max(0, row.position)),
    status: row.status,
    addedAt: row.addedAt,
    lastReadAt: row.lastReadAt,
    wordCount: countWords(row.content),
    paused: paused.includes(String(row.id)),
  }
}

export interface StudioSourcesState {
  sources: StudioSource[]
  loading: boolean
  error: boolean
  reload: () => void
  /** Apply a local change without a refetch, for a write the server already accepted. */
  patch: (id: string, change: Partial<StudioSource>) => void
}

/**
 * One library read per view (#2378). The studio mounts five panels that all need the shelf, and
 * each of them calling the hook used to mean five independent reads of up to 100 full documents
 * and five word counts per render. The provider owns the one read; `useStudioSources()` inside it
 * reads what it already fetched, and a panel rendered on its own still gets its own copy.
 */
const StudioSourcesContext = createContext<StudioSourcesState | null>(null)

export function StudioSourcesProvider({ children }: { children: ReactNode }) {
  const state = useStudioSourcesState(true)
  // `createElement` rather than JSX so this stays a `.ts` module.
  return createElement(StudioSourcesContext.Provider, { value: state }, children)
}

export function useStudioSources(): StudioSourcesState {
  const shared = useContext(StudioSourcesContext)
  // The fallback instance is inert when a provider owns the read, so a panel inside the studio
  // does not fetch a second copy of the library just to throw it away.
  const own = useStudioSourcesState(shared === null)
  return shared ?? own
}

function useStudioSourcesState(enabled: boolean): StudioSourcesState {
  const [rows, setRows] = useState<SourceRow[]>([])
  const [paused, setPaused] = useState<string[]>([])
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState(false)
  const [nonce, setNonce] = useState(0)

  useEffect(() => {
    setPaused(readPaused())
  }, [])

  useEffect(() => {
    if (!enabled) return
    let live = true
    setLoading(true)
    setError(false)
    sharedRead(`library:${nonce}`, () =>
      apiGet<{ sources: SourceRow[] }>('/api/reading', { limit: 100 }),
    )
      .then((result) => {
        if (!live) return
        setRows(result.sources ?? [])
        setLoading(false)
      })
      .catch(() => {
        if (!live) return
        setError(true)
        setLoading(false)
      })
    return () => {
      live = false
    }
  }, [nonce, enabled])

  const reload = useCallback(() => setNonce((n) => n + 1), [])

  // #2378: one conversion per data change, not one per render. Every consumer re-rendered for any
  // reason used to rebuild the whole list, and countWords walked every document body each time.
  // Memoised on (rows, paused): `toStudioSource` counts every document's words, so a render that
  // changes neither must not walk every text again.
  const sources = useMemo(() => rows.map((row) => toStudioSource(row, paused)), [rows, paused])

  const patch = useCallback((id: string, change: Partial<StudioSource>) => {
    setRows((current) =>
      current.map((row) => {
        if (String(row.id) !== id) return row
        return {
          ...row,
          ...(change.title === undefined ? {} : { title: change.title }),
          ...(change.status === undefined ? {} : { status: change.status }),
          ...(change.percent === undefined ? {} : { position: change.percent }),
          ...(change.lastReadAt === undefined ? {} : { lastReadAt: change.lastReadAt }),
        }
      }),
    )
    if (change.paused !== undefined) {
      setPaused((current) => {
        const next = change.paused
          ? current.includes(id)
            ? current
            : [...current, id]
          : current.filter((value) => value !== id)
        writePaused(next)
        return next
      })
    }
  }, [])

  return { sources, loading, error, reload, patch }
}

/** Persist a document's status through the library route, which owns the row. */
export async function saveStatus(id: number, status: string): Promise<boolean> {
  try {
    await apiSend<{ ok: boolean }>(`/api/reading/${id}`, 'PATCH', { status })
    return true
  } catch {
    return false
  }
}

/** Persist a document's title through the library route. */
export async function saveTitle(id: number, title: string): Promise<boolean> {
  try {
    await apiSend<{ ok: boolean }>(`/api/reading/${id}`, 'PATCH', { title })
    return true
  } catch {
    return false
  }
}
