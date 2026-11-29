'use client'

/**
 * Scene switcher (AMB-001.3, AMB-046): one control listing installed scenes
 * only, with live thumbnails of each background. Used on the scene route to
 * pick or switch the active scene; a missing scene can never be chosen
 * because the list comes straight from the scenes table.
 */

import { useQuery } from '@tanstack/react-query'
import type { Scene } from '@learning-hub/core'
import { apiGet } from '@/lib/transport'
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
  const list = useQuery({
    queryKey: ['scenes'],
    queryFn: () => apiGet<{ scenes: SceneRow[] }>('/api/scenes'),
  })
  const scenes = list.data?.scenes ?? []

  return (
    <div
      className={`grid grid-cols-2 gap-2 sm:grid-cols-3 ${className}`}
      role="listbox"
      aria-label="Scenes"
    >
      {scenes.map((row) => {
        const selected = row.id === currentId
        return (
          <button
            key={row.id}
            type="button"
            role="option"
            aria-selected={selected}
            onClick={() => onSelect(row.document)}
            className={`group relative overflow-hidden rounded-xl border text-left transition-colors ${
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
                {row.document.mixer.channels.filter((c) => c.on).length} sounds
              </p>
            </div>
          </button>
        )
      })}
    </div>
  )
}
