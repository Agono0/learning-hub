'use client'

/**
 * The immersive scene on the Focus Time page (spec 08 file 46, AMB-046; file 01, AMB-002 and
 * AMB-013).
 *
 * While a block runs, the scene the device chose plays behind the page's scene panel, using the
 * same background and particle layers the immersive screen uses, so the two never draw two
 * scenes. The person can turn it off on this device (`focus.scene.immersive`, default on). With
 * reduced motion on, the same layers draw their still frame instead of moving.
 *
 * The rule of what shows lives in `@learning-hub/core/focus/immersive-scene`; this component
 * reads the facts (the setting, whether a block runs, the chosen scene, reduced motion) and
 * renders the answer. The scene list and the chosen scene come from the same query key and
 * the same helpers the scene page uses, so one request answers both screens. No audio starts
 * here: the sound stays with the scene page's controls.
 */
import Link from 'next/link'
import { useQuery } from '@tanstack/react-query'
import { Monitor } from 'lucide-react'
import { immersiveScenePlan } from '@learning-hub/core/focus/immersive-scene'
import { contentName } from '@learning-hub/core/ambient/content-names'
import { type Scene } from '@learning-hub/core/ambient/scene'
import { restoreScene } from '@learning-hub/core/ambient/scene-states'
import { useStillness } from '@/motion/capability'
import { apiGet } from '@/lib/transport'
import { useCurrentScene } from '@/lib/current-scene'
import { useStoredSetting, writeStoredSetting } from '@/lib/settings-store'
import { useAppTranslator } from '@/lib/use-app-translator'
import { ErrorBoundary } from '@/ui/ErrorBoundary'
import { SceneBackgroundView } from '@/components/ambient/SceneBackground'
import { SceneOverlays } from '@/components/ambient/SceneOverlays'
import './focus-lane-catalogs'

const GLASS =
  'rounded-2xl border border-neutral-200/60 dark:border-(--hub-border)/60 bg-white/40 dark:bg-(--hub-panel)/40 backdrop-blur-md'

interface SceneRow {
  id: string
  name: string
  document: Scene
  builtIn: boolean
}

/**
 * The scene is a crash-contained card: a failure inside the scene layers shows the boundary's
 * "try again" card and the rest of the Focus Time page keeps running (the timer, the locked
 * screen and the session controls do not depend on it).
 */
export function ImmersiveFocusScene({
  running,
  inRoom,
  onLeaveRoom,
}: {
  running: boolean
  /** The study room the person is in, if any: it is part of the scene, so it is named here. */
  inRoom: boolean
  onLeaveRoom: () => void
}) {
  const locale = useStoredSetting<string>('language.locale')
  const { t } = useAppTranslator(locale)
  return (
    <ErrorBoundary label={t('c4.immersive.title')}>
      <ImmersiveFocusSceneCard running={running} inRoom={inRoom} onLeaveRoom={onLeaveRoom} />
    </ErrorBoundary>
  )
}

function ImmersiveFocusSceneCard({
  running,
  inRoom,
  onLeaveRoom,
}: {
  running: boolean
  inRoom: boolean
  onLeaveRoom: () => void
}) {
  const locale = useStoredSetting<string>('language.locale')
  const { t } = useAppTranslator(locale)
  const enabled = useStoredSetting<boolean>('focus.scene.immersive') !== false
  const onlineScenes = useStoredSetting<boolean>('ambient.online-scenes') === true
  const reducedMotion = useStillness()
  const chosen = useCurrentScene()

  // The same key and request the scene page uses, with no retry: a failed load says so, with a
  // retry, instead of the "no scene" line that used to stand in for it.
  const list = useQuery({
    queryKey: ['scenes'],
    queryFn: () => apiGet<{ scenes: SceneRow[] }>('/api/scenes'),
    retry: false,
  })
  const rows = list.data?.scenes ?? []
  const restored = restoreScene(chosen, rows)
  const row = restored.kind === 'saved' || restored.kind === 'first' ? restored.row : null
  const scene = row?.document ?? null

  const plan = immersiveScenePlan({
    enabled,
    running,
    hasScene: scene !== null,
    reducedMotion,
  })

  const sceneName = row === null ? '' : contentName(row.id, locale).name || row.name

  return (
    <section
      className={`${GLASS} space-y-3 p-4`}
      aria-labelledby="focus-immersive-title"
      data-immersive-reason={plan.reason}
      data-immersive-motion={plan.motion}
    >
      <header className="flex flex-wrap items-baseline justify-between gap-2">
        <div>
          <h2 id="focus-immersive-title" className="text-sm font-semibold text-body">
            {t('c4.immersive.title')}
          </h2>
          <p className="text-xs text-tertiary">{t('c4.immersive.subtitle')}</p>
        </div>
        <button
          type="button"
          aria-pressed={enabled}
          onClick={() => writeStoredSetting('focus.scene.immersive', !enabled)}
          className={`rounded-lg border px-2.5 py-1 text-xs ${
            enabled
              ? 'border-hub-accent/40 bg-hub-accent/10 text-ac-text'
              : 'border-neutral-200 text-tertiary dark:border-(--hub-border)'
          }`}
        >
          {t('c4.immersive.toggle')}
        </button>
      </header>

      {plan.show && scene !== null ? (
        <div
          role="region"
          aria-label={t('c4.immersive.region', { name: sceneName })}
          className="relative aspect-video min-h-40 overflow-hidden rounded-xl border border-neutral-200/60 bg-black dark:border-(--hub-border)/60"
        >
          <SceneBackgroundView background={scene.background} onlineScenesEnabled={onlineScenes} />
          <SceneOverlays overlays={scene.overlays} />
        </div>
      ) : null}

      {list.isError && (
        <p className="flex flex-wrap items-center gap-2 text-11 text-tertiary">
          <span>{t('c4.immersive.loadFailed')}</span>
          <button type="button" className="btn-ghost text-xs" onClick={() => void list.refetch()}>
            {t('c4.failure.retry')}
          </button>
        </p>
      )}

      {!list.isError && (
        <p className="text-11 text-tertiary">
          {plan.reason === 'off'
            ? t('c4.immersive.off')
            : plan.reason === 'no-scene'
              ? t('c4.immersive.noScene')
              : plan.reason === 'idle'
                ? t('c4.immersive.idle')
                : plan.motion === 'still'
                  ? t('c4.immersive.still')
                  : t('c4.immersive.sound')}
        </p>
      )}

      <div className="flex flex-wrap items-center gap-x-4 gap-y-2">
        {row !== null && (
          <Link
            href="/scene"
            className="inline-flex items-center gap-1.5 text-xs text-tertiary hover:text-ac-text"
          >
            <Monitor className="h-3.5 w-3.5" aria-hidden="true" />
            <span>{t('c4.immersive.open')}</span>
          </Link>
        )}
        {/* The room is where the scene happens, so it is one quiet line here rather than a fourth
            peer in the row above. */}
        {inRoom ? (
          <button
            type="button"
            onClick={onLeaveRoom}
            className="inline-flex items-center gap-1.5 text-xs text-tertiary hover:text-ac-text"
          >
            {t('c4.lock.leaveRoom')}
          </button>
        ) : (
          <Link
            href="/online"
            className="inline-flex items-center gap-1.5 text-xs text-tertiary hover:text-ac-text"
          >
            {t('focRoom.open')}
          </Link>
        )}
      </div>
    </section>
  )
}
