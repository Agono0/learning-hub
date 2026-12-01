'use client'

/**
 * Mixer preset bar (AMB-103): saved channel sets, one tap to apply.
 *
 * The core preset model (`presetFromMixer`, `applyPreset`, `searchPresets`,
 * `PRESET_MENU_LIMIT`) shipped with no surface and no store, so a preset could
 * not be saved or reused. The store landed as `/api/ambient/presets`; this is
 * the bar that uses it.
 *
 * - Save captures the current mixer's channels only, never the background or
 *   the timer, so the same preset works in every scene.
 * - Apply goes through `onApply` so the parent stays the owner of mixer state
 *   (it runs the engine and the caps).
 * - The menu is capped at `PRESET_MENU_LIMIT` visible rows with a search field,
 *   because the store allows more presets than a bar can show.
 * - Every control is 44 px on touch and labelled; rename and delete are inline
 *   so the bar never opens a modal over a running scene.
 */

import { useMemo, useState } from 'react'
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query'
import { Check, Pencil, Plus, Trash2, X } from 'lucide-react'
import {
  PRESET_MENU_LIMIT,
  createTranslator,
  presetFromMixer,
  searchPresets,
  type MixerPreset,
  type MixerState,
} from '@learning-hub/core'
import { apiGet, apiSend } from '@/lib/transport'
import { useStoredSetting } from '@/lib/settings-store'

/** A preset as the API returns it: the core model plus its row id and origin. */
interface PresetRow extends MixerPreset {
  sceneId?: string | null
}

interface PresetsResponse {
  ok: boolean
  presets: PresetRow[]
}

const PRESETS_KEY = ['ambient', 'presets'] as const

export function MixerPresetBar({
  mixer,
  sceneId,
  onApply,
  className = '',
}: {
  mixer: MixerState
  sceneId?: string
  onApply: (preset: MixerPreset) => void
  className?: string
}) {
  const locale = useStoredSetting<string>('language.locale')
  const { t } = createTranslator(locale)
  const queryClient = useQueryClient()
  const [query, setQuery] = useState('')
  const [naming, setNaming] = useState(false)
  const [name, setName] = useState('')
  const [renamingId, setRenamingId] = useState<string | null>(null)
  const [renameDraft, setRenameDraft] = useState('')

  const list = useQuery({
    queryKey: PRESETS_KEY,
    queryFn: () => apiGet<PresetsResponse>('/api/ambient/presets'),
  })
  const presets = list.data?.presets ?? []

  const refresh = () => {
    void queryClient.invalidateQueries({ queryKey: PRESETS_KEY })
  }

  const save = useMutation({
    mutationFn: (input: { name: string }) =>
      apiSend<{ ok: boolean }>('/api/ambient/presets', 'POST', {
        name: input.name,
        // Only the channels travel; the server mints the id and the timestamp.
        channels: presetFromMixer('draft', input.name, mixer, '').channels,
        sceneId: sceneId ?? null,
      }),
    onSuccess: () => {
      setName('')
      setNaming(false)
      refresh()
    },
  })

  const rename = useMutation({
    mutationFn: (input: { id: string; name: string }) =>
      apiSend<{ ok: boolean }>(`/api/ambient/presets/${input.id}`, 'PATCH', { name: input.name }),
    onSuccess: () => {
      setRenamingId(null)
      refresh()
    },
  })

  const remove = useMutation({
    mutationFn: (id: string) => apiSend<{ ok: boolean }>(`/api/ambient/presets/${id}`, 'DELETE'),
    onSuccess: refresh,
  })

  const visible = useMemo(() => {
    const matched = query.trim() ? searchPresets(presets, query) : presets
    return matched.slice(0, PRESET_MENU_LIMIT)
  }, [presets, query])

  return (
    <section aria-label={t('ambient.presets.title')} className={className}>
      <header className="mb-2 flex items-center justify-between gap-2">
        <h3 className="text-xs font-medium uppercase tracking-widest text-neutral-500 dark:text-neutral-400">
          {t('ambient.presets.title')}
        </h3>
        <button
          type="button"
          onClick={() => setNaming((open) => !open)}
          className="flex min-h-11 items-center gap-1 rounded-lg px-2 text-xs text-neutral-600 hover:bg-neutral-100 dark:text-neutral-300 dark:hover:bg-neutral-800"
        >
          <Plus className="h-3.5 w-3.5" aria-hidden />
          {t('ambient.presets.save')}
        </button>
      </header>

      {naming ? (
        <form
          className="mb-2 flex items-center gap-1"
          onSubmit={(event) => {
            event.preventDefault()
            const trimmed = name.trim()
            if (trimmed && !save.isPending) save.mutate({ name: trimmed })
          }}
        >
          <input
            autoFocus
            value={name}
            onChange={(event) => setName(event.target.value)}
            placeholder={t('ambient.presets.name')}
            aria-label={t('ambient.presets.name')}
            maxLength={60}
            className="min-h-11 min-w-0 flex-1 rounded-lg border border-neutral-200 px-2 text-sm dark:border-neutral-700 dark:bg-neutral-900"
          />
          <button
            type="submit"
            disabled={save.isPending || name.trim().length === 0}
            aria-label={t('ambient.presets.saveSubmit')}
            className="flex h-11 w-11 items-center justify-center rounded-lg bg-emerald-600 text-white disabled:opacity-40"
          >
            <Check className="h-4 w-4" aria-hidden />
          </button>
          <button
            type="button"
            onClick={() => {
              setNaming(false)
              setName('')
            }}
            aria-label={t('ambient.presets.cancel')}
            className="flex h-11 w-11 items-center justify-center rounded-lg text-neutral-500 hover:bg-neutral-100 dark:hover:bg-neutral-800"
          >
            <X className="h-4 w-4" aria-hidden />
          </button>
        </form>
      ) : null}

      {presets.length > PRESET_MENU_LIMIT ? (
        <input
          value={query}
          onChange={(event) => setQuery(event.target.value)}
          placeholder={t('ambient.presets.search')}
          aria-label={t('ambient.presets.search')}
          className="mb-2 min-h-11 w-full rounded-lg border border-neutral-200 px-2 text-sm dark:border-neutral-700 dark:bg-neutral-900"
        />
      ) : null}

      {list.isLoading ? (
        <p role="status" className="py-2 text-xs text-tertiary">
          {t('ambient.presets.loading')}
        </p>
      ) : list.isError ? (
        <p className="py-2 text-xs text-red-600 dark:text-red-400">{t('ambient.presets.error')}</p>
      ) : presets.length === 0 ? (
        <p className="py-2 text-xs text-tertiary">{t('ambient.presets.empty')}</p>
      ) : visible.length === 0 ? (
        <p className="py-2 text-xs text-tertiary">{t('ambient.presets.noMatch')}</p>
      ) : (
        <ul className="space-y-1">
          {visible.map((preset) => (
            <li key={preset.id} className="flex min-h-11 items-center gap-1">
              {renamingId === preset.id ? (
                <>
                  <input
                    autoFocus
                    value={renameDraft}
                    onChange={(event) => setRenameDraft(event.target.value)}
                    aria-label={t('ambient.presets.renameLabel', { name: preset.name })}
                    maxLength={60}
                    className="min-h-11 min-w-0 flex-1 rounded-lg border border-neutral-200 px-2 text-sm dark:border-neutral-700 dark:bg-neutral-900"
                  />
                  <button
                    type="button"
                    onClick={() => {
                      const trimmed = renameDraft.trim()
                      if (trimmed) rename.mutate({ id: preset.id, name: trimmed })
                    }}
                    aria-label={t('ambient.presets.renameSubmit')}
                    className="flex h-11 w-11 items-center justify-center rounded-lg text-emerald-700 hover:bg-neutral-100 dark:hover:bg-neutral-800"
                  >
                    <Check className="h-4 w-4" aria-hidden />
                  </button>
                  <button
                    type="button"
                    onClick={() => setRenamingId(null)}
                    aria-label={t('ambient.presets.cancel')}
                    className="flex h-11 w-11 items-center justify-center rounded-lg text-neutral-500 hover:bg-neutral-100 dark:hover:bg-neutral-800"
                  >
                    <X className="h-4 w-4" aria-hidden />
                  </button>
                </>
              ) : (
                <>
                  <button
                    type="button"
                    onClick={() => onApply(preset)}
                    className="min-h-11 min-w-0 flex-1 truncate rounded-lg border border-neutral-200 px-2 text-start text-sm hover:border-neutral-400 dark:border-neutral-700 dark:hover:border-neutral-500"
                  >
                    {preset.name}
                    <span className="ms-2 text-[11px] text-faint">
                      {t('ambient.presets.channelCount', { count: preset.channels.length })}
                    </span>
                  </button>
                  <button
                    type="button"
                    onClick={() => {
                      setRenamingId(preset.id)
                      setRenameDraft(preset.name)
                    }}
                    aria-label={t('ambient.presets.rename', { name: preset.name })}
                    className="flex h-11 w-11 items-center justify-center rounded-lg text-neutral-500 hover:bg-neutral-100 dark:hover:bg-neutral-800"
                  >
                    <Pencil className="h-3.5 w-3.5" aria-hidden />
                  </button>
                  <button
                    type="button"
                    onClick={() => remove.mutate(preset.id)}
                    aria-label={t('ambient.presets.delete', { name: preset.name })}
                    className="flex h-11 w-11 items-center justify-center rounded-lg text-neutral-500 hover:bg-red-50 hover:text-red-600 dark:hover:bg-red-950/40"
                  >
                    <Trash2 className="h-3.5 w-3.5" aria-hidden />
                  </button>
                </>
              )}
            </li>
          ))}
        </ul>
      )}

      {save.isError || rename.isError || remove.isError ? (
        <p role="alert" className="mt-2 text-xs text-red-600 dark:text-red-400">
          {t('ambient.presets.failed')}
        </p>
      ) : null}
    </section>
  )
}
