'use client'

/**
 * Scene switcher (AMB-001.3, AMB-046): one control listing installed scenes
 * only, with live thumbnails of each background. Used on the scene route to
 * pick or switch the active scene; a missing scene can never be chosen
 * because the list comes straight from the scenes table.
 *
 * Loaded on demand by `SceneSwitcher.tsx` through `next/dynamic`: the switcher
 * is opened by a click (or drawn in the no-scene empty state) and never on the
 * scene screen's first paint, so its tile thumbnails and labels arrive as their
 * own chunk (SPD-003 rule 2).
 */

import { useState } from 'react'
import { LocalizedLoadFailure } from '@/components/LocalizedLoadFailure'
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query'
import { hiddenScenesInOrder, visibleScenes } from '@learning-hub/core/ambient/scene-hidden'
import { type Scene } from '@learning-hub/core/ambient/scene'
import { apiGet, apiSend } from '@/lib/transport'
import { useStoredSetting } from '@/lib/settings-store'
import { SceneBackgroundView } from './SceneBackground'
import { sceneLabel } from '@/lib/scene-labels'
import { useAppTranslator } from '@/lib/use-app-translator'
import { reportWriteFailure } from '@/lib/write-failure'
import './ambient-lane-catalogs'

interface SceneRow {
  id: string
  name: string
  document: Scene
  builtIn: boolean
}

export function SceneSwitcherBody({
  currentId,
  onSelect,
  className = '',
}: {
  currentId?: string
  onSelect: (scene: Scene) => void
  className?: string
}) {
  const locale = useStoredSetting<string>('language.locale')
  const { t } = useAppTranslator(locale)
  const list = useQuery({
    queryKey: ['scenes'],
    queryFn: () => apiGet<{ scenes: SceneRow[]; hidden?: string[] }>('/api/scenes'),
    // A failed load is retried by the user, never by the app (AMB-7203 rule 2, AMB-8101 rule 2).
    retry: false,
  })
  const scenes = list.data?.scenes ?? []
  // A hidden scene is left out of the list and comes back in its own place
  // (AMB-14100 rule 2, AMB-14102 rule 3). The count is the only thing that says
  // a scene was set aside, and there is no control at all when nothing is.
  const hiddenIds = list.data?.hidden ?? []
  const shown = visibleScenes(scenes, hiddenIds)
  const hidden = hiddenScenesInOrder(scenes, hiddenIds)
  const [hiddenOpen, setHiddenOpen] = useState(false)
  const queryClient = useQueryClient()
  const show = useMutation({
    onError: (err) => reportWriteFailure(err, 'failure.what.scene'),
    mutationFn: (id: string) =>
      apiSend<{ ok: boolean }>(`/api/scenes/${encodeURIComponent(id)}`, 'PATCH', { hidden: false }),
    onSuccess: () => queryClient.invalidateQueries({ queryKey: ['scenes'] }),
  })

  return (
    <div className={className}>
      <div
        className="grid grid-cols-2 gap-2 sm:grid-cols-3"
        role="listbox"
        aria-label={t('ambient.scenes.label')}
      >
        {list.isLoading ? (
          <p role="status" className="col-span-full px-1 py-2 text-xs text-tertiary">
            {t('ambient.scenes.loading')}
          </p>
        ) : list.isError ? (
          <div className="col-span-full px-1 py-2">
            <LocalizedLoadFailure
              error={list.error}
              what={t('failure.what.ambientScenes')}
              onRetry={() => void list.refetch()}
            />
          </div>
        ) : shown.length === 0 ? (
          <p className="col-span-full px-1 py-2 text-xs text-tertiary">
            {t('ambient.scenes.empty')}
          </p>
        ) : null}
        {shown.map((row) => (
          <SceneTile
            key={row.id}
            scene={row.document}
            name={row.name}
            selected={row.id === currentId}
            locale={locale}
            soundsLabel={t('ambient.scenes.sounds', {
              count: row.document.mixer.channels.filter((c) => c.on).length,
            })}
            onSelect={() => onSelect(row.document)}
          />
        ))}
      </div>
      {hidden.length > 0 ? (
        <div className="mt-2">
          <button
            type="button"
            onClick={() => setHiddenOpen((open) => !open)}
            aria-expanded={hiddenOpen}
            className="text-start text-xs text-tertiary underline-offset-2 hover:underline"
          >
            {t('ambient.scenes.hidden.control', { count: hidden.length })}
          </button>
          {hiddenOpen ? (
            <ul className="mt-1 flex flex-wrap gap-1">
              {hidden.map((row) => (
                <li key={row.id}>
                  <button
                    type="button"
                    onClick={() => show.mutate(row.id)}
                    aria-label={t('ambient.scenes.hidden.show', { name: row.name })}
                    className="rounded-full border border-neutral-200 px-2 py-0.5 text-xs text-secondary hover:border-neutral-400 dark:border-neutral-700 dark:hover:border-neutral-500"
                  >
                    {row.name}
                  </button>
                </li>
              ))}
            </ul>
          ) : null}
          {show.isError ? (
            <p role="alert" className="mt-1 text-xs text-danger-text">
              {t('ambient.scenes.hidden.failed')}
            </p>
          ) : null}
        </div>
      ) : null}
    </div>
  )
}

/**
 * One scene tile in the switcher. Presentational on purpose: it takes the labels it prints, so the
 * name a reader sees comes from `sceneLabel` and the tile can be rendered on its own.
 */
export function SceneTile({
  scene,
  name,
  selected,
  locale,
  soundsLabel,
  onSelect,
}: {
  scene: Scene
  name: string
  selected: boolean
  locale: string
  soundsLabel: string
  onSelect: () => void
}) {
  return (
    <button
      type="button"
      role="option"
      aria-selected={selected}
      onClick={onSelect}
      className={`group relative overflow-hidden rounded-xl border text-start transition-colors ${
        selected
          ? 'border-emerald-500 ring-2 ring-emerald-500/40'
          : 'border-neutral-200 hover:border-neutral-400 dark:border-neutral-700 dark:hover:border-neutral-500'
      }`}
    >
      {/* Live thumbnail: the real background renderer, scaled down. */}
      <div className="relative h-20 w-full">
        <SceneBackgroundView background={scene.background} />
      </div>
      <div className="bg-white/85 px-2.5 py-1.5 backdrop-blur dark:bg-neutral-900/85">
        <p
          dir="auto"
          className="truncate text-xs font-medium text-neutral-800 dark:text-neutral-100"
        >
          {sceneLabel(scene.id, name, locale).name}
        </p>
        <p className="text-10 text-faint">{soundsLabel}</p>
      </div>
    </button>
  )
}
