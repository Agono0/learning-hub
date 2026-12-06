'use client'

/**
 * Scene and soundscape link for one habit, plus its session time
 * (spec 08 file 33: AMB-400, AMB-405, AMB-406).
 *
 * The link is a display shortcut the user sets up. It is kept on this
 * device only (localStorage, keyed by owner), it never marks the habit
 * done and never changes its schedule, and removing it leaves both the
 * habit and the scene as they were. A reference to a scene that is not on
 * this device stays stored and shows a note instead of being dropped.
 * Nothing here suggests a scene, a habit or a time. The time row shows a
 * 30 day duration only, with no rate and no comparison.
 */
import { useEffect, useState } from 'react'
import { BUILTIN_PRESETS } from '@learning-hub/core/audio/presets'
import { BUILTIN_SCENES } from '@learning-hub/core/ambient/builtin-scenes'
import { EMPTY_HABIT_LINK, getHabitLink, setHabitLink, type HabitSceneLink } from '@learning-hub/core/habits/scene-link'
import { apiGet } from '@/lib/transport'
import { useAppTranslator } from '@/lib/use-app-translator'
import '../shared-lane-catalogs'

/** One signed-in owner today; a shared device mode does not exist yet. */
export const HABIT_LINK_OWNER = 'local'

export function HabitSceneLinkPanel({ habitId, locale }: { habitId: number; locale: string }) {
  const { t } = useAppTranslator(locale)
  const [link, setLink] = useState<HabitSceneLink>(EMPTY_HABIT_LINK)
  const [seconds, setSeconds] = useState<number | null>(null)

  // Read the stored link and the session time in effects: both depend on
  // browser storage and the device clock, which the server render cannot know.
  useEffect(() => {
    setLink(getHabitLink(window.localStorage, HABIT_LINK_OWNER, habitId) ?? EMPTY_HABIT_LINK)
    let live = true
    apiGet<{ totals: { habitId: number; seconds: number }[] }>(
      `/api/habits/session-time?tzOffset=${new Date().getTimezoneOffset()}`,
    )
      .then((r) => {
        if (live) setSeconds(r.totals.find((x) => x.habitId === habitId)?.seconds ?? 0)
      })
      .catch(() => {
        if (live) setSeconds(null)
      })
    return () => {
      live = false
    }
  }, [habitId])

  const save = (next: HabitSceneLink) => {
    setLink(next)
    setHabitLink(window.localStorage, HABIT_LINK_OWNER, habitId, next)
  }

  const knownScene = link.sceneId === null || BUILTIN_SCENES.some((s) => s.id === link.sceneId)
  const knownSound =
    link.soundscapeId === null || BUILTIN_PRESETS.some((p) => p.id === link.soundscapeId)

  return (
    <div className="space-y-2" dir="auto">
      <p className="label">{t('habits.link.title')}</p>
      <div className="grid gap-2 sm:grid-cols-2">
        <label className="block space-y-1">
          <span className="text-xs text-tertiary">{t('habits.link.scene')}</span>
          <select
            className="input"
            value={link.sceneId ?? ''}
            onChange={(e) => save({ ...link, sceneId: e.target.value || null })}
          >
            <option value="">{t('habits.link.none')}</option>
            {!knownScene && link.sceneId && <option value={link.sceneId}>{link.sceneId}</option>}
            {BUILTIN_SCENES.map((s) => (
              <option key={s.id} value={s.id}>
                {s.name}
              </option>
            ))}
          </select>
        </label>
        <label className="block space-y-1">
          <span className="text-xs text-tertiary">{t('habits.link.sound')}</span>
          <select
            className="input"
            value={link.soundscapeId ?? ''}
            onChange={(e) => save({ ...link, soundscapeId: e.target.value || null })}
          >
            <option value="">{t('habits.link.none')}</option>
            {!knownSound && link.soundscapeId && (
              <option value={link.soundscapeId}>{link.soundscapeId}</option>
            )}
            {BUILTIN_PRESETS.map((p) => (
              <option key={p.id} value={p.id}>
                {p.name}
              </option>
            ))}
          </select>
        </label>
      </div>
      {(!knownScene || !knownSound) && (
        <p className="text-xs text-tertiary">{t('habits.link.missing')}</p>
      )}
      <p className="text-xs text-tertiary">{t('habits.link.help')}</p>
      {seconds !== null && (
        <p className="text-sm text-secondary">
          {t('habits.time.last30', { minutes: Math.round(seconds / 60) })}
        </p>
      )}
      <p className="text-xs text-tertiary">{t('habits.time.privateNote')}</p>
    </div>
  )
}
