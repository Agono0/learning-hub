'use client'

import { formatAppPercent } from '@/lib/format'
import React from 'react'
import dynamic from 'next/dynamic'

/**
 * 3D Memory Palace — walk one of your memory palaces in three dimensions.
 *
 * - The loci are the palace's own items (from /palace) with their real card links.
 * - Room archetypes re-arrange the loci (Roman villa, modern gallery, cyber
 *   sanctum); "Save layout" stores the scene.
 * - Walk with the on-screen pad or W/A/S/D, turn with Q/E; click a pedestal (or a
 *   list row) to select it. The meter shows distance, gain and stereo pan from
 *   core's spatial-audio model (Method of Loci; Dresler 2017).
 * - No raw fetch: uses apiGet/apiSend from @/lib/transport.
 */
import { useEffect, useMemo, useRef, useState } from 'react'
import Link from 'next/link'
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query'
import type { PalaceWalkHandle } from '@/lib/three/palace-walk-scene'
import { calculateSpatialAudioAttenuation, moveAlongYaw } from '@learning-hub/core/spatial'
import {
  type EnvironmentArchetype,
  type SpatialLocus,
  type SpatialVector3,
} from '@learning-hub/core/spatial/types'
import {
  ArrowDown,
  ArrowLeft,
  ArrowRight,
  ArrowUp,
  Box,
  Compass,
  Layers,
  Move3d,
  RotateCcw,
  RotateCw,
  Save,
  Volume2,
} from 'lucide-react'
import { apiGet, apiSend } from '@/lib/transport'
import { cachedPlaceholder } from '@/lib/query-cache-persist'
import { useReducedMotion } from '@/lib/useReducedMotion'
/**
 * three.js is the heaviest dependency in the app and only this view needs it, so the
 * studio is loaded on demand instead of riding in the route's first bundle. The fallback
 * is a plain panel, not a spinner over nothing: the page around it is already usable.
 */
const MemoryPalace3DStudio = dynamic(
  () => import('@/components/MemoryPalace3DStudio').then((m) => m.MemoryPalace3DStudio),
  {
    ssr: false,
    loading: () => (
      <div className="panel flex min-h-64 items-center justify-center text-sm text-tertiary">
        Loading the 3D scene…
      </div>
    ),
  },
)
import {
  Button,
  Callout,
  EmptyState,
  IconButton,
  PageHeader,
  Panel,
  SelectField,
  Skeleton,
} from '@/ui'
import { ChipPicker } from '@/components/ui/chip-picker'
import { MotionSurface } from '@/motion'
import { reportWriteFailure, writeFailureText } from '@/lib/write-failure'
import { useAppTranslator } from '@/lib/use-app-translator'

interface PalaceListResponse {
  palaces: Array<{ palace: { id: number; name: string }; items: unknown[] }>
}

interface SceneResponse {
  ok: boolean
  persisted: boolean
  palaceName: string
  scene: {
    palaceId: number
    environmentArchetype: EnvironmentArchetype
    cameraStartPos: { x: number; y: number; z: number; pitch: number; yaw: number } | null
    spatialLoci: SpatialLocus[]
    audioPanningEnabled: boolean
  }
}

const ARCHETYPES: Array<{ value: EnvironmentArchetype; labelKey: string }> = [
  { value: 'roman_villa', labelKey: 's4.page.palace-3d.roomStyle.roman_villa' },
  { value: 'modern_gallery', labelKey: 's4.page.palace-3d.roomStyle.modern_gallery' },
  { value: 'cyber_sanctum', labelKey: 's4.page.palace-3d.roomStyle.cyber_sanctum' },
  { value: 'renaissance_library', labelKey: 's4.page.palace-3d.roomStyle.renaissance_library' },
  { value: 'zen_monastery', labelKey: 's4.page.palace-3d.roomStyle.zen_monastery' },
]

const STEP_M = 1
const TURN_RAD = Math.PI / 12 // 15°

const COLORS: Record<
  EnvironmentArchetype,
  { bg: number; floor: number; locus: number; light: number }
> = {
  roman_villa: { bg: 0x0f172a, floor: 0x1e293b, locus: 0x94a3b8, light: 0xf8fafc },
  modern_gallery: { bg: 0x18181b, floor: 0x27272a, locus: 0xa1a1aa, light: 0xf8fafc },
  cyber_sanctum: { bg: 0x050510, floor: 0x0a0a20, locus: 0x818cf8, light: 0x38bdf8 },
  renaissance_library: { bg: 0x1c130c, floor: 0x2b1d12, locus: 0xd97706, light: 0xfef3c7 },
  zen_monastery: { bg: 0x0f1410, floor: 0x1a241c, locus: 0x34d399, light: 0xecfdf5 },
}

const errorText = (e: unknown) => writeFailureText(e, 'failure.what.change')

export default function Palace3dPage() {
  const { t } = useAppTranslator()
  const queryClient = useQueryClient()
  const mountRef = useRef<HTMLDivElement>(null)
  const sceneHandleRef = useRef<PalaceWalkHandle | null>(null)
  const [palaceId, setPalaceId] = useState<number | null>(null)
  const [viewMode, setViewMode] = useState<'studio' | 'classic'>('studio')
  const [archetypeOverride, setArchetypeOverride] = useState<EnvironmentArchetype | null>(null)
  const [selectedId, setSelectedId] = useState<string | null>(null)
  const [cameraPos, setCameraPos] = useState<SpatialVector3>([0, 1.6, 5])
  const [yaw, setYaw] = useState(0)
  const reducedMotion = useReducedMotion()

  const palaces = useQuery<PalaceListResponse>({
    queryKey: ['palaces-for-3d'],
    queryFn: () => apiGet<PalaceListResponse>('/api/palace'),
    // Paint the list from the last answer instead of a skeleton, and say so below when
    // that is what is on screen: an old list that looks current is a wrong answer.
    placeholderData: () => cachedPlaceholder<PalaceListResponse>(['palaces-for-3d'])?.data,
  })
  useEffect(() => {
    if (palaceId === null && palaces.data?.palaces[0])
      setPalaceId(palaces.data.palaces[0].palace.id)
  }, [palaces.data, palaceId])

  const sceneQuery = useQuery<SceneResponse>({
    queryKey: ['palace-3d-scene', palaceId, archetypeOverride],
    queryFn: () =>
      apiGet<SceneResponse>('/api/spatial/palace-3d', {
        palaceId: palaceId ?? undefined,
        archetype: archetypeOverride ?? undefined,
      }),
    enabled: palaceId !== null,
  })
  const scene = sceneQuery.data?.scene
  const archetype = scene?.environmentArchetype ?? 'roman_villa'
  const loci = useMemo(() => scene?.spatialLoci ?? [], [scene])
  const selected = loci.find((l) => l.id === selectedId) ?? null

  // Reset the walker to the scene's start whenever a different scene loads.
  const start = scene?.cameraStartPos
  useEffect(() => {
    setCameraPos([start?.x ?? 0, start?.y ?? 1.6, start?.z ?? 5])
    setYaw(start?.yaw ?? 0)
  }, [palaceId, start?.x, start?.y, start?.z, start?.yaw])

  const saveLayout = useMutation({
    onError: (err) => reportWriteFailure(err, 'failure.what.palace3d'),
    // The studio passes the room style and loci it is showing; they win over the page's copy.
    mutationFn: (studio?: { archetype: EnvironmentArchetype; loci: SpatialLocus[] }) =>
      apiSend('/api/spatial/palace-3d', 'POST', {
        palaceId,
        title: sceneQuery.data?.palaceName ?? 'Palace',
        environmentArchetype: studio?.archetype ?? archetype,
        cameraStartPos: { x: cameraPos[0], y: cameraPos[1], z: cameraPos[2], pitch: 0, yaw },
        loci: studio?.loci ?? loci,
        audioPanningEnabled: scene?.audioPanningEnabled ?? true,
      }),
    onSuccess: () => {
      setArchetypeOverride(null)
      void queryClient.invalidateQueries({ queryKey: ['palace-3d-scene', palaceId] })
    },
  })

  // Keep the newest camera and selection where the loader can read them: the scene
  // module arrives after the first render, and it must open on the right view.
  const latestRef = useRef({ cameraPos, yaw, selectedId })
  latestRef.current = { cameraPos, yaw, selectedId }

  // ── Build the WebGL scene (once per archetype + loci) ─────────────────────
  useEffect(() => {
    const mount = mountRef.current
    if (!mount || !scene) return
    let cancelled = false
    let handle: PalaceWalkHandle | null = null

    // three.js loads here, not with the route: this module is the only thing that
    // imports it, so the page's first paint does not carry the library.
    void import('@/lib/three/palace-walk-scene')
      .then(({ createPalaceWalk }) => {
        if (cancelled) return
        handle = createPalaceWalk({
          mount,
          loci,
          colors: COLORS[archetype],
          reducedMotion,
          onSelect: (id) => setSelectedId(id),
        })
        sceneHandleRef.current = handle
        if (handle) {
          handle.setCamera(latestRef.current.cameraPos, latestRef.current.yaw)
          handle.setSelected(latestRef.current.selectedId)
        }
      })
      .catch(() => {
        // No WebGL, or the chunk failed to load: the loci list below still works.
        sceneHandleRef.current = null
      })

    return () => {
      cancelled = true
      handle?.dispose()
      sceneHandleRef.current = null
    }
  }, [scene, archetype, loci, reducedMotion])

  // ── Move the real camera (no scene rebuild) ───────────────────────────────
  useEffect(() => {
    sceneHandleRef.current?.setCamera(cameraPos, yaw)
  }, [cameraPos, yaw, scene])

  // ── Selection highlight (no scene rebuild) ────────────────────────────────
  useEffect(() => {
    sceneHandleRef.current?.setSelected(selectedId)
  }, [selectedId, scene])

  const walk = (forward: number, strafe: number) =>
    setCameraPos((p) => moveAlongYaw(p, yaw, forward * STEP_M, strafe * STEP_M))
  const turn = (dir: 1 | -1) => setYaw((y) => y + dir * TURN_RAD)

  // Keyboard: W/A/S/D walk, Q/E turn — ignored while typing in a field.
  const walkRef = useRef(walk)
  walkRef.current = walk
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      const t = e.target as HTMLElement | null
      if (
        t &&
        (t.tagName === 'INPUT' ||
          t.tagName === 'TEXTAREA' ||
          t.tagName === 'SELECT' ||
          t.isContentEditable)
      )
        return
      const k = e.key.toLowerCase()
      if (k === 'w') walkRef.current(1, 0)
      else if (k === 's') walkRef.current(-1, 0)
      else if (k === 'a') walkRef.current(0, -1)
      else if (k === 'd') walkRef.current(0, 1)
      else if (k === 'q') setYaw((y) => y + TURN_RAD)
      else if (k === 'e') setYaw((y) => y - TURN_RAD)
    }
    window.addEventListener('keydown', onKey)
    return () => window.removeEventListener('keydown', onKey)
  }, [])

  const attenuation = selected
    ? calculateSpatialAudioAttenuation(cameraPos, yaw, selected.position)
    : null
  const padBtn =
    'flex h-11 w-11 items-center justify-center rounded-lg bg-neutral-800 text-white hover:bg-neutral-700'

  return (
    <MotionSurface id="palace-3d.page" className="mx-auto max-w-5xl space-y-6">
      <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
        <PageHeader
          title={t('s4.page.palace-3d.title')}
          subtitle={t('s4.page.palace-3d.subtitle')}
          icon={<Box className="h-5 w-5" />}
        />
        {/* View switcher — kit ChipPicker (choose-one mode row) */}
        <ChipPicker<'studio' | 'classic'>
          className="shrink-0"
          label={t('s4.page.palace-3d.viewMode.label')}
          items={[
            { value: 'studio', label: t('s4.page.palace-3d.viewMode.studio'), icon: <Move3d /> },
            { value: 'classic', label: t('s4.page.palace-3d.viewMode.classic'), icon: <Layers /> },
          ]}
          value={viewMode}
          onChange={setViewMode}
        />
      </div>

      {palaces.isPlaceholderData ? (
        <p className="mt-2 text-sm text-tertiary">
          {t('s4.page.palace-3d.placeholder')}
        </p>
      ) : null}

      {palaces.isLoading ? (
        <Skeleton className="h-96" />
      ) : palaces.isError ? (
        <Callout tone="danger" title={t('s4.page.palace-3d.loadError.title')}>
          <Button variant="ghost" onClick={() => void palaces.refetch()}>
            {t('s4.page.palace-3d.loadError.retry')}
          </Button>
        </Callout>
      ) : viewMode === 'studio' ? (
        <MemoryPalace3DStudio
          palaceId={palaceId ?? 1}
          palaceTitle={sceneQuery.data?.palaceName || 'Memory Palace'}
          initialArchetype={archetype}
          initialLoci={loci.length > 0 ? loci : undefined}
          onSaveScene={(studioArchetype, studioLoci) => {
            saveLayout.mutate({ archetype: studioArchetype, loci: studioLoci })
          }}
          // Grading a locus goes through the same review path as the review page,
          // so the locus card's FSRS state is the only schedule (SPR-103, SPR-204).
          onRecordReview={(cardId, rating) => {
            void apiSend('/api/review', 'POST', {
              cardId,
              grade: rating,
              confidence: rating >= 3 ? 1 : 0,
            }).catch((err: unknown) => {
              reportWriteFailure(err, 'failure.what.grade')
            })
          }}
        />
      ) : (palaces.data?.palaces.length ?? 0) === 0 ? (
        <EmptyState
          icon={<Box className="h-6 w-6" />}
          title={t('s4.page.palace-3d.empty.title')}
          action={
            <Link className="btn" href="/palace">
              {t('s4.page.palace-3d.empty.action')}
            </Link>
          }
        >
          {t('s4.page.palace-3d.empty.body')}
        </EmptyState>
      ) : (
        <>
          <Panel>
            <div className="grid gap-2 sm:grid-cols-[1fr_1fr_auto] sm:items-end">
              <SelectField
                label={t('s4.page.palace-3d.palace.label')}
                value={palaceId ?? ''}
                onChange={(e) => {
                  setPalaceId(Number(e.target.value))
                  setArchetypeOverride(null)
                  setSelectedId(null)
                }}
              >
                {palaces.data!.palaces.map(({ palace }) => (
                  <option key={palace.id} value={palace.id}>
                    {palace.name}
                  </option>
                ))}
              </SelectField>
              <SelectField
                label={t('s4.page.palace-3d.roomStyle.label')}
                value={archetype}
                onChange={(e) => {
                  setArchetypeOverride(e.target.value as EnvironmentArchetype)
                  setSelectedId(null)
                }}
              >
                {ARCHETYPES.map((a) => (
                  <option key={a.value} value={a.value}>
                    {t(a.labelKey)}
                  </option>
                ))}
              </SelectField>
              <Button
                variant={sceneQuery.data?.persisted && !archetypeOverride ? 'ghost' : 'primary'}
                icon={<Save className="h-4 w-4" />}
                loading={saveLayout.isPending}
                disabled={!scene}
                onClick={() => saveLayout.mutate()}
              >
                {t('s4.page.palace-3d.save.action')}
              </Button>
            </div>
            {saveLayout.isError ? (
              <Callout tone="danger" title={t('s4.page.palace-3d.save.error.title')}>
                {errorText(saveLayout.error)}
              </Callout>
            ) : saveLayout.isSuccess ? (
              <p className="text-xs text-tertiary">
                {t('s4.page.palace-3d.save.success')}
              </p>
            ) : !sceneQuery.data?.persisted || archetypeOverride ? (
              <p className="text-xs text-tertiary">{t('s4.page.palace-3d.save.preview')}</p>
            ) : null}
          </Panel>

          {sceneQuery.isLoading ? (
            <Skeleton className="h-80" />
          ) : sceneQuery.isError ? (
            <Callout tone="danger" title={t('s4.page.palace-3d.sceneError.title')}>
              {errorText(sceneQuery.error)}
            </Callout>
          ) : (
            <>
              <div className="relative overflow-hidden rounded-2xl border border-neutral-200 bg-neutral-950 dark:border-(--hub-border)">
                <div ref={mountRef} className="h-[340px] w-full md:h-[460px]" />
                <div className="absolute start-2 top-2 flex items-center gap-2 rounded-lg bg-black/60 px-2.5 py-1.5 font-mono text-xs text-neutral-300">
                  <Compass className="h-3.5 w-3.5 text-status-info-text" />
                  <span>
                    ({cameraPos[0]}, {cameraPos[2]}) ·{' '}
                    {Math.round(((((yaw * 180) / Math.PI) % 360) + 360) % 360)}°
                  </span>
                </div>
                {attenuation ? (
                  <div className="absolute end-2 top-2 flex max-w-[60%] items-center gap-2 rounded-lg bg-black/60 px-2.5 py-1.5 font-mono text-xs text-status-success-text">
                    <Volume2 className="h-3.5 w-3.5 shrink-0" />
                    <span>
                      {attenuation.distance} m · gain {formatAppPercent(attenuation.gain)} · pan{' '}
                      {attenuation.stereoPan}
                    </span>
                  </div>
                ) : null}
                <div
                  className="absolute bottom-2 end-2 grid grid-cols-3 gap-1 rounded-xl bg-black/50 p-1.5"
                  aria-label={t('s4.page.palace-3d.controls.aria')}
                >
                  <IconButton label={t('s4.page.palace-3d.controls.turnLeft')} onClick={() => turn(1)} className={padBtn}>
                    <RotateCcw className="h-4 w-4" />
                  </IconButton>
                  <IconButton
                    label={t('s4.page.palace-3d.controls.forward')}
                    onClick={() => walk(1, 0)}
                    className={padBtn}
                  >
                    <ArrowUp className="h-4 w-4" />
                  </IconButton>
                  <IconButton label={t('s4.page.palace-3d.controls.turnRight')} onClick={() => turn(-1)} className={padBtn}>
                    <RotateCw className="h-4 w-4" />
                  </IconButton>
                  <IconButton label={t('s4.page.palace-3d.controls.left')} onClick={() => walk(0, -1)} className={padBtn}>
                    <ArrowLeft className="h-4 w-4 rtl:-scale-x-100" />
                  </IconButton>
                  <IconButton label={t('s4.page.palace-3d.controls.back')} onClick={() => walk(-1, 0)} className={padBtn}>
                    <ArrowDown className="h-4 w-4" />
                  </IconButton>
                  <IconButton label={t('s4.page.palace-3d.controls.right')} onClick={() => walk(0, 1)} className={padBtn}>
                    <ArrowRight className="h-4 w-4 rtl:-scale-x-100" />
                  </IconButton>
                </div>
              </div>

              {loci.length === 0 ? (
                <EmptyState icon={<Box className="h-6 w-6" />} title={t('s4.page.palace-3d.noLoci.title')}>
                  {t('s4.page.palace-3d.noLoci.bodyBefore')}{' '}
                  <Link href="/palace" className="underline">
                    {t('s4.page.palace-3d.noLoci.bodyLink')}
                  </Link>{' '}
                  {t('s4.page.palace-3d.noLoci.bodyAfter')}
                </EmptyState>
              ) : (
                <Panel title={t('s4.page.palace-3d.loci.title')}>
                  <div className="grid grid-cols-1 gap-2 sm:grid-cols-2 md:grid-cols-3">
                    {loci.map((loc, i) => (
                      <button
                        type="button"
                        key={loc.id}
                        aria-pressed={selectedId === loc.id}
                        onClick={() => setSelectedId(loc.id)}
                        className={`min-h-[44px] space-y-1 rounded-xl border p-3 text-start text-xs transition ${
                          selectedId === loc.id
                            ? 'border-indigo-500 bg-indigo-600/10'
                            : 'border-neutral-200 hover:border-neutral-400 dark:border-(--hub-border)'
                        }`}
                      >
                        <div className="flex items-center justify-between gap-2">
                          <span className="truncate font-semibold">
                            {i + 1}. {loc.title}
                          </span>
                          <span className="shrink-0 font-mono text-xs text-tertiary">
                            [{loc.position[0]}, {loc.position[2]}]
                          </span>
                        </div>
                        <p className="text-tertiary">
                          {loc.cardId ? t('s4.page.palace-3d.loci.linkedCard', { id: loc.cardId }) : t('s4.page.palace-3d.loci.noCard')}
                        </p>
                      </button>
                    ))}
                  </div>
                </Panel>
              )}
            </>
          )}
        </>
      )}
    </MotionSurface>
  )
}
