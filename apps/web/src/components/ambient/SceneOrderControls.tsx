'use client'

/**
 * Scene order controls (AMB-1206): the picker's order is data the user sets,
 * not creation time, so a scene moved to the top is still there tomorrow on
 * every device.
 *
 * - The list comes from `GET /api/scenes/order` and the write is one
 *   `PUT /api/scenes/order` with the full id order, which the route refuses
 *   unless it matches the installed set exactly — a stale tab cannot hide a
 *   scene by sending a short list.
 * - The move itself is core's `moveScene`, so the clamping rules match the
 *   POST route the panel also exposes.
 * - Buttons are 44 px and labelled; the row also announces its position so a
 *   screen reader user hears where the scene went.
 */

import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query'
import { ArrowDown, ArrowUp } from 'lucide-react'
import { createTranslator, moveScene } from '@learning-hub/core'
import { apiGet, apiSend } from '@/lib/transport'
import { useStoredSetting } from '@/lib/settings-store'

interface OrderRow {
  id: string
  name: string
  sortOrder: number
  builtIn: boolean
}

interface OrderResponse {
  ok: boolean
  order: string[]
  scenes: OrderRow[]
  canAdd: { ok: boolean; error?: 'scene-limit' }
}

const ORDER_KEY = ['scenes', 'order'] as const

export function SceneOrderControls({ className = '' }: { className?: string }) {
  const locale = useStoredSetting<string>('language.locale')
  const { t } = createTranslator(locale)
  const queryClient = useQueryClient()

  const list = useQuery({
    queryKey: ORDER_KEY,
    queryFn: () => apiGet<OrderResponse>('/api/scenes/order'),
  })
  const rows = list.data?.scenes ?? []
  const ids = rows.map((row) => row.id)

  const save = useMutation({
    mutationFn: (next: string[]) =>
      apiSend<{ ok: boolean; order: string[] }>('/api/scenes/order', 'PUT', { ids: next }),
    onSuccess: () => {
      void queryClient.invalidateQueries({ queryKey: ORDER_KEY })
      void queryClient.invalidateQueries({ queryKey: ['scenes'] })
    },
  })

  const move = (id: string, delta: number) => {
    const index = ids.indexOf(id)
    if (index < 0) return
    save.mutate(moveScene(ids, id, index + delta))
  }

  return (
    <section aria-label={t('ambient.order.title')} className={className}>
      <header className="mb-2 flex items-baseline justify-between gap-2">
        <h2 className="text-xs font-medium uppercase tracking-widest text-neutral-500 dark:text-neutral-400">
          {t('ambient.order.title')}
        </h2>
        <span className="text-[11px] text-faint">{t('ambient.order.hint')}</span>
      </header>

      {list.isLoading ? (
        <p role="status" className="py-2 text-xs text-tertiary">
          {t('ambient.order.loading')}
        </p>
      ) : list.isError ? (
        <p className="py-2 text-xs text-red-600 dark:text-red-400">{t('ambient.order.error')}</p>
      ) : rows.length === 0 ? (
        <p className="py-2 text-xs text-tertiary">{t('ambient.order.empty')}</p>
      ) : (
        <ol className="space-y-1">
          {rows.map((row, index) => (
            <li
              key={row.id}
              className="flex min-h-11 items-center gap-2 rounded-xl border border-neutral-200 px-2 dark:border-neutral-700"
            >
              <span className="w-5 shrink-0 text-center text-[11px] tabular-nums text-faint">
                {index + 1}
              </span>
              <span className="min-w-0 flex-1 truncate text-sm text-neutral-800 dark:text-neutral-100">
                {row.name}
              </span>
              <span className="sr-only">
                {t('ambient.order.position', { position: index + 1, total: rows.length })}
              </span>
              <button
                type="button"
                onClick={() => move(row.id, -1)}
                disabled={index === 0 || save.isPending}
                aria-label={t('ambient.order.moveUp', { name: row.name })}
                className="flex h-11 w-11 items-center justify-center rounded-lg text-neutral-500 hover:bg-neutral-100 disabled:opacity-30 dark:text-neutral-400 dark:hover:bg-neutral-800"
              >
                <ArrowUp className="h-4 w-4" aria-hidden />
              </button>
              <button
                type="button"
                onClick={() => move(row.id, 1)}
                disabled={index === rows.length - 1 || save.isPending}
                aria-label={t('ambient.order.moveDown', { name: row.name })}
                className="flex h-11 w-11 items-center justify-center rounded-lg text-neutral-500 hover:bg-neutral-100 disabled:opacity-30 dark:text-neutral-400 dark:hover:bg-neutral-800"
              >
                <ArrowDown className="h-4 w-4" aria-hidden />
              </button>
            </li>
          ))}
        </ol>
      )}

      {save.isError ? (
        <p role="alert" className="mt-2 text-xs text-red-600 dark:text-red-400">
          {t('ambient.order.saveError')}
        </p>
      ) : null}
    </section>
  )
}
