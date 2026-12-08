'use client'

/**
 * /ink: a vector handwriting page (spec 18/01). Strokes are saved to the database through
 * /api/ink/page/ink-main/strokes as the compact payload from core, so every synced device sees them, and
 * the page can be downloaded as SVG. Pen presets come from /api/ink/presets.
 *
 * Saving is diffed: only strokes added, edited or removed since the last good save are sent, one request at
 * a time, after a short pause. A failed save keeps the changes on screen and retries. A page drawn before
 * this version (kept in localStorage) is moved to the database once, then the local copy is removed.
 * Everything is read in effects, never during render, so server and client markup match.
 */
import { useCallback, useEffect, useRef, useState } from 'react'
import { Download, PenLine, Trash2 } from 'lucide-react'
import { decodeStroke, encodeStroke, type InkStroke } from '@learning-hub/core/ink/index'
import { newInkIdPrefix } from '@learning-hub/core/ink/editor'
import type { InkPreset } from '@learning-hub/core/ink/presets'
import { Button, Callout, PageHeader, Skeleton } from '@/ui'
import { VectorInkPad, inkToSvg, type VectorInkPadHandle } from '@/ui/VectorInkPad'
import { HandwritingSearch } from '@/components/ink/HandwritingSearch'
import { InkPenSettings, useSeenPointers } from '@/components/ink/InkPenSettings'
import { RegionLayer, RegionsPanel, useInkRegions } from '@/components/ink/InkRegions'
import { useInkPenPrefs } from '@/lib/ink-pen-prefs'
import { useStoredSetting } from '@/lib/settings-store'
import { MotionSurface } from '@/motion'
import { HubApiError, apiGet, apiSend } from '@/lib/transport'
import { useAppTranslator } from '@/lib/use-app-translator'
import './ink-lane-catalogs'

const LEGACY_KEY = 'lh.ink.page.v1'
const STROKES_URL = '/api/ink/page/ink-main/strokes'
const PAGE = { width: 1000, height: 640 }
/** Regions are stored with the same page the strokes are: owner `page`, id `ink-main`, page 0. */
const REGION_OWNER = { ownerType: 'page', ownerId: 'ink-main' } as const
const SAVE_DELAY_MS = 600
const RETRY_DELAY_MS = 3000

type SaveState = 'saved' | 'saving' | 'error'

function readLegacy(): InkStroke[] {
  // A page drawn before this version has ids s0, s1, ...: give them unique ones so a second device
  // migrating its own old page cannot collide with them.
  const prefix = newInkIdPrefix().replace('s-', 'l-')
  try {
    const raw = localStorage.getItem(LEGACY_KEY)
    const list: unknown = raw ? JSON.parse(raw) : []
    const out: InkStroke[] = []
    if (Array.isArray(list)) {
      list.forEach((item, i) => {
        const s = decodeStroke(`${prefix}${i}`, item)
        if (s) out.push(s)
      })
    }
    return out
  } catch {
    return []
  }
}

export default function InkPage() {
  const locale = useStoredSetting<string>('language.locale')
  const { t } = useAppTranslator(locale)
  const [strokes, setStrokes] = useState<InkStroke[] | null>(null)
  const [presets, setPresets] = useState<InkPreset[] | null>(null)
  /** This device's pen: its curve, its hover preview and its snap switch (HNG-001..003). */
  const [penPrefs, setPenPrefs] = useInkPenPrefs()
  /** Every pointer kind the pad has seen, so the pen test pad appears only after a pen. */
  const [seenPointers, notePointer] = useSeenPointers()
  /** Reduced motion: the hover preview is drawn without animating. */
  const [reducedMotion, setReducedMotion] = useState(false)
  const [error, setError] = useState<string | null>(null)
  const [saveState, setSaveState] = useState<SaveState>('saved')
  const [padKey, setPadKey] = useState(0)
  /**
   * The mounted pad's own handle. Clearing the page is a document action, but it has to happen
   * inside the pad as ONE history step, or the pad's undo (toolbar, Ctrl/Cmd+Z) has nothing to
   * restore and a reader who clears by mistake loses the page. Remounting the pad is what
   * discarded that history. Restoring after a clear still remounts, because the pad reads its
   * initial strokes on mount - that is the page's own way back, not the clear itself.
   */
  const pad = useRef<VectorInkPadHandle | null>(null)
  /** What the last clear removed, so the person can take it back. */
  const lastCleared = useRef<InkStroke[] | null>(null)
  const [cleared, setCleared] = useState(false)
  const latest = useRef<InkStroke[]>([])
  /** id -> JSON of the payload the server has. */
  const server = useRef<Map<string, string>>(new Map())
  const inFlight = useRef(false)
  const timer = useRef<ReturnType<typeof setTimeout> | null>(null)
  const presetsStored = useRef(false)
  const getStrokes = useCallback(() => latest.current, [])
  const regions = useInkRegions({
    ...REGION_OWNER,
    getStrokes,
    pageSize: PAGE,
    pen: { handle: penPrefs.handle, grid: penPrefs.grid, palm: penPrefs.palm },
    t,
  })
  /** `/ink?region=<id>` (a search result) selects and highlights that region once the list has loaded. */
  const [highlightId, setHighlightId] = useState<string | null>(null)
  const { regions: regionList, loaded: regionsLoaded, select: selectRegion } = regions
  useEffect(() => {
    if (!regionsLoaded) return
    const wanted = new URLSearchParams(window.location.search).get('region')
    if (wanted && regionList.some((r) => r.id === wanted)) {
      setHighlightId(wanted)
      selectRegion(wanted)
    }
  }, [regionsLoaded, regionList, selectRegion])

  const flush = useCallback(async () => {
    if (inFlight.current) return
    const want = new Map(latest.current.map((s) => [s.id, JSON.stringify(encodeStroke(s))]))
    const append: { id: string; payload: unknown }[] = []
    for (const s of latest.current) {
      if (server.current.get(s.id) !== want.get(s.id))
        append.push({ id: s.id, payload: encodeStroke(s) })
    }
    const remove = [...server.current.keys()].filter((id) => !want.has(id))
    if (append.length === 0 && remove.length === 0) {
      setSaveState('saved')
      return
    }
    inFlight.current = true
    setSaveState('saving')
    try {
      // Send in batches the API accepts, removals first.
      for (let i = 0; i < Math.max(1, remove.length); i += 200) {
        const slice = remove.slice(i, i + 200)
        if (slice.length === 0) break
        await apiSend(STROKES_URL, 'PUT', { ...PAGE, remove: slice })
        slice.forEach((id) => server.current.delete(id))
      }
      for (let i = 0; i < append.length; i += 200) {
        const slice = append.slice(i, i + 200)
        await apiSend(STROKES_URL, 'PUT', { ...PAGE, append: slice })
        slice.forEach((s) => server.current.set(s.id, want.get(s.id)!))
      }
      setError(null)
      inFlight.current = false
      // Edits made while this save ran are picked up by the next pass.
      void flush()
    } catch {
      inFlight.current = false
      setSaveState('error')
      setError(t('l6.ink.pageSaveError'))
      if (timer.current) clearTimeout(timer.current)
      timer.current = setTimeout(() => void flush(), RETRY_DELAY_MS)
    }
  }, [t])

  useEffect(() => {
    const query = window.matchMedia('(prefers-reduced-motion: reduce)')
    setReducedMotion(query.matches)
    const onChangeMotion = () => setReducedMotion(query.matches)
    query.addEventListener('change', onChangeMotion)
    return () => query.removeEventListener('change', onChangeMotion)
  }, [])

  useEffect(() => {
    let alive = true
    void (async () => {
      let loaded: InkStroke[] = []
      try {
        const body = await apiGet<{ strokes: { id: string; payload: unknown }[] }>(STROKES_URL)
        for (const item of body.strokes) {
          const s = decodeStroke(item.id, item.payload)
          if (s) {
            loaded.push(s)
            server.current.set(s.id, JSON.stringify(item.payload))
          }
        }
      } catch (e) {
        if (e instanceof HubApiError && e.status === 404) {
          // First visit with this version: move a page drawn before it, once.
          loaded = readLegacy()
        } else {
          if (alive) {
            setError(t('l6.ink.pageLoadError'))
            setStrokes([])
          }
          return
        }
      }
      if (!alive) return
      latest.current = loaded
      setStrokes(loaded)
      if (loaded.length > 0 && server.current.size === 0) {
        await flush()
        if (server.current.size > 0) {
          try {
            localStorage.removeItem(LEGACY_KEY)
          } catch {
            // Nothing to remove if storage is unavailable.
          }
        }
      }
    })()
    void (async () => {
      try {
        const body = await apiGet<{ presets: InkPreset[]; stored: boolean }>('/api/ink/presets')
        presetsStored.current = body.stored
        if (alive) setPresets(body.presets)
      } catch {
        if (alive) {
          setError((e) => e ?? t('l6.ink.presetLoadError'))
          setPresets([])
        }
      }
    })()
    return () => {
      alive = false
      if (timer.current) clearTimeout(timer.current)
    }
    // Load once; `t` only changes the wording of an error.
  }, [])

  const onChange = useCallback(
    (next: InkStroke[]) => {
      latest.current = next
      setSaveState('saving')
      if (timer.current) clearTimeout(timer.current)
      timer.current = setTimeout(() => void flush(), SAVE_DELAY_MS)
    },
    [flush],
  )

  const putPreset = (p: InkPreset) => apiSend('/api/ink/presets', 'PUT', { preset: p })
  const onPresetsChange = useCallback(
    async (all: InkPreset[], changed: InkPreset | null) => {
      try {
        if (!presetsStored.current) {
          // The user had only the built-in list: store all of it, so editing one does not hide the rest.
          for (const [i, p] of all.entries()) await putPreset({ ...p, sort: i })
          presetsStored.current = true
        } else if (changed) {
          await putPreset({ ...changed, sort: all.findIndex((p) => p.id === changed.id) })
        }
        setError(null)
      } catch {
        setError(t('l6.ink.presetSaveError'))
      }
    },
    [t],
  )

  const download = () => {
    const blob = new Blob([inkToSvg(latest.current)], { type: 'image/svg+xml' })
    const url = URL.createObjectURL(blob)
    const a = document.createElement('a')
    a.href = url
    a.download = 'ink-page.svg'
    a.click()
    URL.revokeObjectURL(url)
  }

  const clearAll = () => {
    lastCleared.current = latest.current
    setCleared(latest.current.length > 0)
    latest.current = []
    setStrokes([])
    // One history step inside the pad, so its own undo restores the strokes. No remount: a new pad
    // would open empty and the undo would have nothing behind it.
    pad.current?.clear()
    if (timer.current) clearTimeout(timer.current)
    setSaveState('saving')
    void flush()
  }

  /**
   * Put the cleared strokes back. They merge with anything drawn since the clear rather than
   * replacing it, and the save that already ran picks them up as appends on its next pass.
   */
  const undoClear = () => {
    const back = lastCleared.current
    if (!back) return
    lastCleared.current = null
    setCleared(false)
    const merged = [...back, ...latest.current]
    latest.current = merged
    setStrokes(merged)
    setPadKey((k) => k + 1)
    setSaveState('saving')
    void flush()
  }

  return (
    <MotionSurface id="ink.canvas" as="section" className="space-y-5">
      <PageHeader
        icon={<PenLine className="h-6 w-6" aria-hidden />}
        title={t('l6.ink.title')}
        subtitle={t('l6.ink.subtitleSynced')}
        actions={
          <>
            <span className="text-xs text-tertiary" role="status" aria-live="polite">
              {saveState === 'saving'
                ? t('l6.ink.saving')
                : saveState === 'saved'
                  ? t('l6.ink.saved')
                  : ''}
            </span>
            <Button variant="secondary" onClick={download} disabled={!strokes}>
              <Download className="h-4 w-4" aria-hidden /> {t('l6.ink.download')}
            </Button>
            <Button variant="ghost" onClick={clearAll} disabled={!strokes || strokes.length === 0}>
              <Trash2 className="h-4 w-4 text-rose-500" aria-hidden /> {t('l6.ink.clear')}
            </Button>
          </>
        }
      />
      {error && <Callout tone="warning">{error}</Callout>}
      {cleared && (
        <Callout tone="info">
          <span className="me-2">{t('l6.ink.cleared')}</span>
          <Button variant="secondary" onClick={undoClear}>
            {t('l6.ink.undoClear')}
          </Button>
        </Callout>
      )}
      {strokes && presets ? (
        <VectorInkPad
          key={padKey}
          apiRef={pad}
          initialStrokes={strokes}
          onChange={onChange}
          presets={presets}
          onPresetsChange={(all, changed) => void onPresetsChange(all, changed)}
          penCurve={penPrefs.curve}
          hoverPreviewEnabled={penPrefs.hover}
          snapEnabled={penPrefs.snap}
          reducedMotion={reducedMotion}
          onPointerKind={notePointer}
          overlay={<RegionLayer state={regions} t={t} highlightId={highlightId} />}
        />
      ) : (
        <Skeleton className="h-[420px] w-full rounded-2xl" />
      )}
      <RegionsPanel state={regions} t={t} />
      <InkPenSettings prefs={penPrefs} onChange={setPenPrefs} seenPointers={seenPointers} t={t} />
      <HandwritingSearch pageId="ink-main" notebookId="ink-main" t={t} />
    </MotionSurface>
  )
}
