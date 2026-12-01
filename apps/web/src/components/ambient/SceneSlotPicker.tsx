'use client'

/**
 * Time-of-day slot picker (AMB-1203): which scene the morning, day, evening and
 * night open with.
 *
 * - Bindings come from `GET /api/scenes/slots`, which also returns the current
 *   hour, the slot that hour falls in, and the scene that would open now — so
 *   the picker can show what the screen would actually do rather than only what
 *   is stored.
 * - Each change is one `PUT /api/scenes/slots` for that slot, with `null` to
 *   clear it. A slot pointing at a deleted scene is shown as unset, because the
 *   resolver falls back rather than opening an empty screen.
 * - Choices are plain selects (native on touch) and every label names the part
 *   of the day, so the control reads the same in AR as in EN.
 */

import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query'
import { createTranslator, SCENE_SLOTS, type SceneSlot } from '@learning-hub/core'
import { apiGet, apiSend } from '@/lib/transport'
import { useStoredSetting } from '@/lib/settings-store'

interface SlotRow {
  slot: SceneSlot
  sceneId: string | null
}

interface SlotsResponse {
  ok: boolean
  slots: SlotRow[]
  hour: number
  nowSlot: SceneSlot
  resolved: string | null
}

interface SceneRow {
  id: string
  name: string
}

const SLOTS_KEY = ['scenes', 'slots'] as const

export function SceneSlotPicker({ className = '' }: { className?: string }) {
  const locale = useStoredSetting<string>('language.locale')
  const { t } = createTranslator(locale)
  const queryClient = useQueryClient()

  const slots = useQuery({
    queryKey: SLOTS_KEY,
    queryFn: () => apiGet<SlotsResponse>('/api/scenes/slots'),
  })
  const scenes = useQuery({
    queryKey: ['scenes'],
    queryFn: () => apiGet<{ scenes: SceneRow[] }>('/api/scenes'),
  })

  const bind = useMutation({
    mutationFn: (input: { slot: SceneSlot; sceneId: string | null }) =>
      apiSend<{ ok: boolean }>('/api/scenes/slots', 'PUT', input),
    onSuccess: () => {
      void queryClient.invalidateQueries({ queryKey: SLOTS_KEY })
    },
  })

  const byslot = new Map((slots.data?.slots ?? []).map((row) => [row.slot, row.sceneId]))
  const installed = scenes.data?.scenes ?? []
  const names = new Map(installed.map((row) => [row.id, row.name]))
  const resolvedName = slots.data?.resolved ? names.get(slots.data.resolved) : undefined

  return (
    <section aria-label={t('ambient.slots.title')} className={className}>
      <header className="mb-2 flex items-baseline justify-between gap-2">
        <h2 className="text-xs font-medium uppercase tracking-widest text-neutral-500 dark:text-neutral-400">
          {t('ambient.slots.title')}
        </h2>
        {slots.data ? (
          <span className="text-[11px] text-faint">
            {t('ambient.slots.now', {
              slot: t(`ambient.slots.name.${slots.data.nowSlot}`),
              scene: resolvedName ?? t('ambient.slots.none'),
            })}
          </span>
        ) : null}
      </header>

      {slots.isLoading ? (
        <p role="status" className="py-2 text-xs text-tertiary">
          {t('ambient.slots.loading')}
        </p>
      ) : slots.isError ? (
        <p className="py-2 text-xs text-red-600 dark:text-red-400">{t('ambient.slots.error')}</p>
      ) : (
        <ul className="space-y-1">
          {SCENE_SLOTS.map((slot) => {
            const current = byslot.get(slot) ?? ''
            const stale = current !== '' && !names.has(current)
            return (
              <li key={slot} className="flex min-h-11 items-center gap-2">
                <label htmlFor={`scene-slot-${slot}`} className="w-24 shrink-0 text-sm">
                  {t(`ambient.slots.name.${slot}`)}
                </label>
                <select
                  id={`scene-slot-${slot}`}
                  value={stale ? '' : current}
                  disabled={bind.isPending}
                  onChange={(event) =>
                    bind.mutate({
                      slot,
                      sceneId: event.target.value === '' ? null : event.target.value,
                    })
                  }
                  className="min-h-11 flex-1 rounded-xl border border-neutral-200 bg-white px-2 text-sm dark:border-neutral-700 dark:bg-neutral-900"
                >
                  <option value="">{t('ambient.slots.none')}</option>
                  {installed.map((row) => (
                    <option key={row.id} value={row.id}>
                      {row.name}
                    </option>
                  ))}
                </select>
              </li>
            )
          })}
        </ul>
      )}

      <p className="mt-2 text-[11px] text-faint">{t('ambient.slots.hint')}</p>
      {bind.isError ? (
        <p role="alert" className="mt-1 text-xs text-red-600 dark:text-red-400">
          {t('ambient.slots.saveError')}
        </p>
      ) : null}
    </section>
  )
}
