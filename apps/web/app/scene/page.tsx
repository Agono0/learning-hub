'use client'

/**
 * Immersive scene route (AMB-002.1). Shows the current scene full-viewport;
 * the switcher (installed scenes only, AMB-046) sits behind one control.
 * The current scene id persists in localStorage until scene-session state
 * lands with the focus-session slice (5e).
 */

import { useEffect, useState } from 'react'
import dynamic from 'next/dynamic'
import { useRouter } from 'next/navigation'
import { useQuery } from '@tanstack/react-query'
import { type Scene } from '@learning-hub/core'
import { apiGet } from '@/lib/transport'
import { SceneScreen } from '@/components/ambient/SceneScreen'
import { SceneSwitcher } from '@/components/ambient/SceneSwitcher'
import { SceneShareSheet } from '@/components/ambient/SceneShareSheet'
import { AmbientFace } from '@/components/ambient/AmbientFace'
import { RoomScenePanel } from '@/components/ambient/RoomScenePanel'
import { SceneQualityNotice } from '@/components/ambient/SceneQualityNotice'
import { useStoredSetting } from '@/lib/settings-store'
import { writeDeviceStorage } from '@/lib/device-storage'
import { useAppTranslator } from '@/lib/use-app-translator'

const CURRENT_SCENE_KEY = 'ambient.current-scene'

// Both sheets are opened by a click and never on first paint (the rule in
// `packages/core/src/perf/heavy-modules.json`), so each is its own chunk. The page mounts one only
// after it has been asked for, so the first load does not fetch either.
const BackgroundPicker = dynamic(
  () => import('@/components/ambient/BackgroundPicker').then((m) => m.BackgroundPicker),
  { ssr: false },
)
const ScenePreferencesSheet = dynamic(
  () => import('@/components/ambient/ScenePreferencesSheet').then((m) => m.ScenePreferencesSheet),
  { ssr: false },
)

interface SceneRow {
  id: string
  name: string
  document: Scene
  builtIn: boolean
}

export default function ScenePage() {
  const router = useRouter()
  const [current, setCurrent] = useState<Scene | null>(null)
  const [switching, setSwitching] = useState(false)
  const [sharing, setSharing] = useState(false)
  const [pickingBackground, setPickingBackground] = useState(false)
  const [preferencesOpen, setPreferencesOpen] = useState(false)
  const [listShown, setListShown] = useState(false)
  // Once a sheet has been opened it stays mounted, so closing and reopening keeps its state.
  const [pickerMounted, setPickerMounted] = useState(false)
  const [preferencesMounted, setPreferencesMounted] = useState(false)
  // Privacy gate (AMB-046): network backgrounds only load when the user
  // has explicitly enabled online scenes in settings.
  const onlineScenesEnabled = useStoredSetting<boolean>('ambient.online-scenes')
  const { t } = useAppTranslator()

  const list = useQuery({
    queryKey: ['scenes'],
    queryFn: () => apiGet<{ scenes: SceneRow[] }>('/api/scenes'),
  })
  const scenes = list.data?.scenes ?? []

  // Restore the last scene (or fall back to the first installed one).
  useEffect(() => {
    if (current || scenes.length === 0) return
    const savedId = window.localStorage.getItem(CURRENT_SCENE_KEY)
    const saved = scenes.find((row) => row.id === savedId) ?? scenes[0]
    if (saved) setCurrent(saved.document)
  }, [scenes, current])

  // `?settings=1` opens the settings sheet directly: a reader can bookmark the settings they
  // keep changing, and the render sweep can photograph the sheet without a click.
  useEffect(() => {
    if (typeof window === 'undefined') return
    if (new URLSearchParams(window.location.search).get('settings') === '1')
      setPreferencesOpen(true)
  }, [])

  useEffect(() => {
    if (pickingBackground) setPickerMounted(true)
  }, [pickingBackground])
  useEffect(() => {
    if (preferencesOpen) setPreferencesMounted(true)
  }, [preferencesOpen])

  const select = (scene: Scene) => {
    setCurrent(scene)
    writeDeviceStorage(CURRENT_SCENE_KEY, scene.id)
    setSwitching(false)
  }

  if (!current) {
    return (
      <div className="mx-auto max-w-2xl p-6">
        <div className="relative mb-6 h-[30rem] overflow-hidden rounded-2xl bg-neutral-950">
          <AmbientFace timerText={null} sessionRunning={false} notes={[]} empty />
        </div>
        <h1 className="mb-2 text-lg font-semibold">{t('ambient.prefs.sceneChoose')}</h1>
        {/* Why there is no scene to show: still loading, could not load, or none installed. */}
        <p role="status" className="mb-4 text-sm text-neutral-600 dark:text-neutral-300">
          {list.isError
            ? t('ambient.scenes.error')
            : list.isLoading
              ? t('ambient.scenes.loading')
              : t('ambient.scenes.empty')}
        </p>
        {/* The one action: open the switcher. */}
        {!listShown && (
          <button
            type="button"
            onClick={() => setListShown(true)}
            aria-expanded={false}
            className="mb-4 min-h-11 rounded-full bg-neutral-900 px-5 py-2 text-sm font-medium text-white hover:bg-neutral-700 dark:bg-white dark:text-neutral-900"
          >
            {t('ambient.prefs.sceneOpenList')}
          </button>
        )}
        {listShown && <SceneSwitcher onSelect={select} />}
        <RoomScenePanel scenes={scenes.map((row) => ({ id: row.id, name: row.name }))} />
      </div>
    )
  }

  return (
    <>
      <SceneScreen
        scene={current}
        onlineScenesEnabled={onlineScenesEnabled}
        onExit={() => router.push('/focus')}
      />
      {/* One switch control; the list itself shows installed scenes only. */}
      {/* One pinned row for the four controls: it stays one line high and scrolls sideways at 360 instead of overlapping the timer. */}
      <div className="fixed end-4 top-4 z-[60] flex max-w-[calc(100vw-2rem)] gap-2 overflow-x-auto">
        {/* The switch control; the list itself shows installed scenes only. */}
        <button
          type="button"
          onClick={() => setSwitching((s) => !s)}
          className="min-h-11 shrink-0 rounded-full bg-black/50 px-3 py-2 text-xs sm:px-4 font-medium text-white/90 backdrop-blur transition-colors hover:bg-black/70"
        >
          {t('ambient.scenes.label')}
        </button>
        <button
          type="button"
          onClick={() => setSharing(true)}
          className="min-h-11 shrink-0 rounded-full bg-black/50 px-3 py-2 text-xs sm:px-4 font-medium text-white/90 backdrop-blur transition-colors hover:bg-black/70"
        >
          {t('ambient.share.open')}
        </button>
        <button
          type="button"
          onClick={() => setPickingBackground(true)}
          className="min-h-11 shrink-0 rounded-full bg-black/50 px-3 py-2 text-xs sm:px-4 font-medium text-white/90 backdrop-blur transition-colors hover:bg-black/70"
        >
          {t('ambient.preset.title')}
        </button>
        {/* The settings the spec calls one surface for: motion, flashing, brightness, volume,
            announcements, the shortcut list and the credits. */}
        <button
          type="button"
          onClick={() => setPreferencesOpen((open) => !open)}
          className="min-h-11 shrink-0 rounded-full bg-black/50 px-3 py-2 text-xs sm:px-4 font-medium text-white/90 backdrop-blur transition-colors hover:bg-black/70"
        >
          {t('ambient.prefs.open')}
        </button>
      </div>
      {preferencesMounted && (
        <ScenePreferencesSheet open={preferencesOpen} onClose={() => setPreferencesOpen(false)} />
      )}
      <SceneQualityNotice />
      {pickerMounted && (
        <BackgroundPicker
          scene={current}
          open={pickingBackground}
          onClose={() => setPickingBackground(false)}
          onSaved={setCurrent}
        />
      )}
      <RoomScenePanel scenes={scenes.map((row) => ({ id: row.id, name: row.name }))} floating />
      <SceneShareSheet scene={current} open={sharing} onClose={() => setSharing(false)} />
      {switching && (
        <div className="fixed inset-x-4 top-16 z-[60] mx-auto max-w-2xl rounded-2xl bg-white/90 p-4 shadow-xl backdrop-blur dark:bg-neutral-900/90">
          <SceneSwitcher currentId={current.id} onSelect={select} />
        </div>
      )}
    </>
  )
}
