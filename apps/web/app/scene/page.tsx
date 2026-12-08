'use client'

/**
 * Immersive scene route (AMB-002.1). Shows the current scene full-viewport;
 * the switcher (installed scenes only, AMB-046) sits behind one control.
 *
 * The screen is a view of the app's one focus session, not a second one: the timer it shows, the
 * pause it takes, the extension it adds and the block it ends all belong to the global focus timer
 * (`@/lib/use-global-timer`), which is the same session the Focus Time page starts, pauses and
 * records. With no block running it offers to start one instead of counting on its own.
 *
 * The current scene id is device-local (`@/lib/current-scene`), and the Focus Time page reads the
 * same value, so the two screens name one scene.
 */

import { useEffect, useState } from 'react'
import dynamic from 'next/dynamic'
import { useRouter } from 'next/navigation'
import { useQuery } from '@tanstack/react-query'
import { type Scene } from '@learning-hub/core/ambient/scene'
import { restoreScene, retryOffer } from '@learning-hub/core/ambient/scene-states'
import {
  isNoopTransition,
  mixerFromScene,
  planSceneTransition,
} from '@learning-hub/core/ambient/scene-engine'
import { apiGet } from '@/lib/transport'
import { SceneScreen } from '@/components/ambient/SceneScreen'
import { SceneSwitcher } from '@/components/ambient/SceneSwitcher'
import { SceneShareSheet } from '@/components/ambient/SceneShareSheet'
import { AmbientFace } from '@/components/ambient/AmbientFace'
import { RoomScenePanel } from '@/components/ambient/RoomScenePanel'
import { SceneQualityNotice } from '@/components/ambient/SceneQualityNotice'
import { useStoredSetting } from '@/lib/settings-store'
import { readCurrentScene, writeCurrentScene } from '@/lib/current-scene'
import { useGlobalTimer } from '@/lib/use-global-timer'
import { useAppTranslator } from '@/lib/use-app-translator'
import { useSceneLayout } from '@/components/ambient/useSceneLayout'
import './scene-lane-catalogs'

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
  // The saved scene is not installed any more: nothing is chosen for the user (AMB-7201 rule 3,
  // AMB-5802 rule 5), and the one action is to open the list.
  const [savedMissing, setSavedMissing] = useState(false)
  // Failed loads in a row. It starts at zero every time the screen opens (AMB-8101 rule 4) and
  // goes back to zero when a load succeeds (AMB-7203 rule 4).
  const [failures, setFailures] = useState(0)
  const [moreOpen, setMoreOpen] = useState(false)
  const layout = useSceneLayout()
  const small = layout !== 'full' && !moreOpen
  // Once a sheet has been opened it stays mounted, so closing and reopening keeps its state.
  const [pickerMounted, setPickerMounted] = useState(false)
  const [preferencesMounted, setPreferencesMounted] = useState(false)
  // Privacy gate (AMB-046): network backgrounds only load when the user
  // has explicitly enabled online scenes in settings.
  const onlineScenesEnabled = useStoredSetting<boolean>('ambient.online-scenes')
  const { t } = useAppTranslator()
  // The one focus session, shared with the Focus Time page.
  const timer = useGlobalTimer()

  const list = useQuery({
    queryKey: ['scenes'],
    queryFn: () => apiGet<{ scenes: SceneRow[] }>('/api/scenes'),
    // The app never retries a failed load on its own (AMB-7203 rule 2, AMB-8101 rule 2): a retry
    // is the user's tap on the one action below.
    retry: false,
  })
  const scenes = list.data?.scenes ?? []
  useEffect(() => {
    if (list.isError) setFailures((n) => n + 1)
  }, [list.isError, list.errorUpdatedAt])
  useEffect(() => {
    if (list.isSuccess) setFailures(0)
  }, [list.isSuccess, list.dataUpdatedAt])

  // Restore the last scene (or fall back to the first installed one).
  useEffect(() => {
    if (current || scenes.length === 0) return
    const restored = restoreScene(readCurrentScene(), scenes)
    if (restored.kind === 'saved' || restored.kind === 'first') setCurrent(restored.row.document)
    else if (restored.kind === 'saved-missing') setSavedMissing(true)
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

  /**
   * Picking the scene that is already playing is not a switch. `planSceneTransition` says what the
   * audio layer would do with the pick and `isNoopTransition` says whether any of it is audible;
   * when none of it is, the screen keeps the scene it has instead of handing the same mixer back to
   * the engine and restarting a fade on every channel (AMB-103 rule 3). This is the use the rule
   * module documents in its own comment, and the page did not ask it before.
   */
  const select = (scene: Scene) => {
    if (current && isNoopTransition(planSceneTransition(mixerFromScene(current), scene))) {
      setSwitching(false)
      return
    }
    setCurrent(scene)
    setSavedMissing(false)
    writeCurrentScene(scene.id)
    setSwitching(false)
  }

  /**
   * What this screen shows of the running block. A focus block and the pause inside it are the
   * session; a break is shown too, because the timer is running, but a break cannot be extended or
   * ended here (the extension rules are the focus block's, and ending a break is not ending a
   * session).
   */
  const phase = timer.state.phase
  const sessionView =
    phase === 'focusing' || phase === 'paused' || phase === 'breaking'
      ? {
          remaining: timer.remaining,
          plannedMinutes: timer.plannedMinutes,
          paused: phase === 'paused',
          inBreak: phase === 'breaking',
          task: timer.task,
        }
      : null

  if (!current) {
    return (
      <div className="mx-auto max-w-2xl p-6">
        <div className="relative mb-6 h-[30rem] overflow-hidden rounded-2xl bg-neutral-950">
          <AmbientFace timerText={null} sessionRunning={false} notes={[]} empty />
        </div>
        <h1 className="mb-2 text-lg font-semibold">{t('ambient.prefs.sceneChoose')}</h1>
        {/* Why there is no scene to show: still loading, could not load, the saved scene is gone, or
            none installed. One line, then one action (AMB-7200 rule 1, AMB-5103 rules 1 and 6). */}
        <p
          role={list.isError ? 'alert' : 'status'}
          className="mb-4 text-sm text-neutral-600 dark:text-neutral-300"
        >
          {list.isError
            ? retryOffer(failures) === 'retry'
              ? t('ambient.scenes.error')
              : t('ambient.state.scenesFailedFinal')
            : savedMissing
              ? t('ambient.state.savedMissing')
              : list.isLoading
                ? t('ambient.scenes.loading')
                : t('ambient.scenes.empty')}
        </p>
        {/* A failed load offers Try again, once more each time and never after the third
            (AMB-7203 rules 1 and 3, AMB-8101 rules 1 and 3); a failure is not counted anywhere but
            here and nothing is sent (AMB-7204 rules 1 and 2, AMB-8104 rule 1). */}
        {list.isError && retryOffer(failures) === 'retry' && (
          <button
            type="button"
            onClick={() => void list.refetch()}
            disabled={list.isFetching}
            className="mb-4 min-h-11 rounded-full bg-neutral-900 px-5 py-2 text-sm font-medium text-white hover:bg-neutral-700 dark:bg-white dark:text-neutral-900"
          >
            {t('ambient.state.retry')}
          </button>
        )}
        {/* The retry is capped on purpose (AMB-7203 rules 1 and 3, AMB-8101 rules 1 and 3), but its
            end state used to be a sentence with nothing to click, so a persistent failure could only
            be escaped by reloading the app from outside it (#2775). The cap still holds; the last
            step is now the reload the reader would have performed by hand, under the same word. */}
        {list.isError && retryOffer(failures) !== 'retry' && (
          <button
            type="button"
            onClick={() => window.location.reload()}
            className="mb-4 min-h-11 rounded-full bg-neutral-900 px-5 py-2 text-sm font-medium text-white hover:bg-neutral-700 dark:bg-white dark:text-neutral-900"
          >
            {t('ambient.state.retry')}
          </button>
        )}
        {/* Otherwise the one action: the switcher, as a control that says whether it is open.
            `aria-expanded` was hardcoded to `false` on a button that unmounted as soon as the list
            opened, so a screen reader was told "collapsed" while the list was on screen and there
            was no way to close it again (#2775). The button now stays, announces its state, and
            toggles; the label is the one the catalog already carries. */}
        {!list.isError && (
          <button
            type="button"
            onClick={() => setListShown((open) => !open)}
            aria-expanded={listShown}
            aria-controls="scene-switcher"
            className="mb-4 min-h-11 rounded-full bg-neutral-900 px-5 py-2 text-sm font-medium text-white hover:bg-neutral-700 dark:bg-white dark:text-neutral-900"
          >
            {t('ambient.prefs.sceneOpenList')}
          </button>
        )}
        {!list.isError && listShown && (
          <div id="scene-switcher">
            <SceneSwitcher onSelect={select} />
          </div>
        )}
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
        moreOpen={moreOpen}
        onToggleMore={() => setMoreOpen((open) => !open)}
        session={sessionView}
        onStartSession={(minutes) => void timer.start({ plannedMinutes: minutes })}
        onPauseSession={timer.pause}
        onResumeSession={timer.resume}
        onExtendSession={timer.extend}
        onEndSession={() => void timer.end({ completed: false })}
      />
      {/* A list that fails to load while a session runs changes nothing on this screen: the session
          keeps playing the scene it started with, and the failure shows only in the switcher's own
          list (AMB-8102 rules 1, 3 and 4). */}
      {/* One switch control; the list itself shows installed scenes only. */}
      {/* One pinned row for the four controls: it wraps onto a second line at 360 rather than scrolling a label out of view. */}
      <div
        hidden={small}
        className="dark fixed end-4 top-4 z-[60] flex max-w-[calc(100vw-2rem)] flex-wrap justify-end gap-2"
      >
        {/* The switch control; the list itself shows installed scenes only. */}
        <button
          type="button"
          onClick={() => setSwitching((s) => !s)}
          aria-expanded={switching}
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
          aria-expanded={preferencesOpen}
          className="min-h-11 shrink-0 rounded-full bg-black/50 px-3 py-2 text-xs sm:px-4 font-medium text-white/90 backdrop-blur transition-colors hover:bg-black/70"
        >
          {t('ambient.prefs.open')}
        </button>
      </div>
      {preferencesMounted && (
        <ScenePreferencesSheet open={preferencesOpen} onClose={() => setPreferencesOpen(false)} />
      )}
      <SceneQualityNotice compact={small} />
      {pickerMounted && (
        <BackgroundPicker
          scene={current}
          open={pickingBackground}
          onClose={() => setPickingBackground(false)}
          onSaved={setCurrent}
        />
      )}
      {!small && (
        <RoomScenePanel scenes={scenes.map((row) => ({ id: row.id, name: row.name }))} floating />
      )}
      <SceneShareSheet scene={current} open={sharing} onClose={() => setSharing(false)} />
      {switching && (
        <div className="fixed inset-x-4 top-16 z-[60] mx-auto max-w-2xl max-h-[calc(100dvh-5rem)] overflow-y-auto overscroll-contain rounded-2xl bg-white/90 p-4 shadow-xl backdrop-blur dark:bg-neutral-900/90">
          <SceneSwitcher currentId={current.id} onSelect={select} />
        </div>
      )}
    </>
  )
}
