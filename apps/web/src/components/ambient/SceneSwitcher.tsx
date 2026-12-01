'use client'

/**
 * Scene switcher (AMB-001.3, AMB-046): one control listing installed scenes
 * only, with live thumbnails of each background. Used on the scene route to
 * pick or switch the active scene; a missing scene can never be chosen
 * because the list comes straight from the scenes table.
 */

import { useQuery } from '@tanstack/react-query'
import { createTranslator, type Scene } from '@learning-hub/core'
import { apiGet } from '@/lib/transport'
import { useStoredSetting } from '@/lib/settings-store'
import { SceneBackgroundView } from './SceneBackground'

interface SceneRow {
  id: string
  name: string
  document: Scene
  builtIn: boolean
}

export function SceneSwitcher({
  currentId,
  onSelect,
  className = '',
}: {
  currentId?: string
  onSelect: (scene: Scene) => void
  className?: string
}) {
  const locale = useStoredSetting<string>('language.locale')
  const { t } = createTranslator(locale)
  const list = useQuery({
    queryKey: ['scenes'],
    queryFn: () => apiGet<{ scenes: SceneRow[] }>('/api/scenes'),
  })
  const scenes = list.data?.scenes ?? []

  return (
    <div
      className={`grid grid-cols-2 gap-2 sm:grid-cols-3 ${className}`}
      role="listbox"
      aria-label={t('ambient.scenes.label')}
    >
      {list.isLoading ? (
        <p role="status" className="col-span-full px-1 py-2 text-xs text-tertiary">
          {t('ambient.scenes.loading')}
        </p>
      ) : list.isError ? (
        <p role="alert" className="col-span-full px-1 py-2 text-xs text-danger-text">
          {t('ambient.scenes.error')}
        </p>
      ) : scenes.length === 0 ? (
        <p className="col-span-full px-1 py-2 text-xs text-tertiary">{t('ambient.scenes.empty')}</p>
      ) : null}
      {scenes.map((row) => {
        const selected = row.id === currentId
        return (
          <button
            key={row.id}
            type="button"
            role="option"
            aria-selected={selected}
            onClick={() => onSelect(row.document)}
            className={`group relative overflow-hidden rounded-xl border text-start transition-colors ${
              selected
                ? 'border-emerald-500 ring-2 ring-emerald-500/40'
                : 'border-neutral-200 hover:border-neutral-400 dark:border-neutral-700 dark:hover:border-neutral-500'
            }`}
          >
            {/* Live thumbnail: the real background renderer, scaled down. */}
            <div className="relative h-20 w-full">
              <SceneBackgroundView background={row.document.background} />
            </div>
            <div className="bg-white/85 px-2.5 py-1.5 backdrop-blur dark:bg-neutral-900/85">
              <p className="truncate text-xs font-medium text-neutral-800 dark:text-neutral-100">
                {row.name}
              </p>
              <p className="text-[10px] text-faint">
                {t('ambient.scenes.sounds', {
                  count: row.document.mixer.channels.filter((c) => c.on).length,
                })}
              </p>
            </div>
          </button>
        )
      })}
    </div>
  )
}
