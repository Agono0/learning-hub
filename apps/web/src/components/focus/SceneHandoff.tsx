'use client'

/**
 * The scene this device is in, on the Focus Time page (spec 08 file 46, AMB-046; file 193).
 *
 * The immersive screen and the Focus Time page are two views of one session, so the page that
 * starts the block names the scene it will play and offers the one control that opens it. The
 * scene id comes from `@/lib/current-scene`, which the immersive screen writes when a scene is
 * chosen, and the name comes from the same installed-scene list under the same query key, so the
 * two screens never fetch two lists or name one scene differently.
 *
 * Nothing here starts, stops or changes a session: it names the scene the block plays, and the
 * immersive link beside it opens that scene.
 */
import { useQuery } from '@tanstack/react-query'
import { Monitor } from 'lucide-react'
import { contentName } from '@learning-hub/core/ambient/content-names'
import { apiGet } from '@/lib/transport'
import { useCurrentScene } from '@/lib/current-scene'
import { useStoredSetting } from '@/lib/settings-store'
import { useAppTranslator } from '@/lib/use-app-translator'
import './focus-lane-catalogs'

interface SceneRow {
  id: string
  name: string
}

export function SceneHandoff() {
  const locale = useStoredSetting<string>('language.locale')
  const { t } = useAppTranslator(locale)
  const chosen = useCurrentScene()
  // The same key the immersive screen uses, so one request answers both and a switch refreshes
  // both (the scene list is installed scenes only, AMB-046).
  const list = useQuery({
    queryKey: ['scenes'],
    queryFn: () => apiGet<{ scenes: SceneRow[] }>('/api/scenes'),
    retry: false,
  })
  // A failed read is not "no scene chosen": the row used to fall through to the `none` line,
  // which told the reader something about their own choices that was not true.
  if (list.isError) {
    return (
      <div
        className="flex flex-wrap items-center gap-2 text-xs text-tertiary"
        data-scene-handoff="unknown"
      >
        <Monitor className="h-3.5 w-3.5" aria-hidden="true" />
        <span>{t('focScene.handoff.failed')}</span>
        <button type="button" className="btn-ghost text-xs" onClick={() => void list.refetch()}>
          {t('c4.failure.retry')}
        </button>
      </div>
    )
  }
  const rows = list.data?.scenes ?? []
  const row = rows.find((candidate) => candidate.id === chosen) ?? rows[0] ?? null
  const name = row === null ? null : contentName(row.id, locale).name || row.name

  return (
    <div
      className="flex flex-wrap items-center gap-2 text-xs text-tertiary"
      data-scene-handoff={row?.id ?? 'none'}
    >
      <Monitor className="h-3.5 w-3.5" aria-hidden="true" />
      <span>
        {name === null ? t('focScene.handoff.none') : t('focScene.handoff.current', { name })}
      </span>
    </div>
  )
}
