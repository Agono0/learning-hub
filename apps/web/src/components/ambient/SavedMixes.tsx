'use client'

/**
 * Saved mixes on the ambient mixer (AMB-205) and the one sentence layering does not promise
 * (AMB-206). A mix is the sounds, levels and on or off of the current channels, kept on this
 * device (rule 6), at most ten (rule 2). Applying one replaces the channels and never touches the
 * master volume or the volume profile (rule 5); a sound this device cannot play is skipped and
 * named once (rule 4). Delete asks once and says it cannot be recovered (rule 7). All rules live
 * in `@learning-hub/core/audio/layering`; this component renders and forwards.
 */

import { useEffect, useState } from 'react'
import { BookmarkPlus, Trash2 } from 'lucide-react'
import { SOUND_GENERATORS } from '@learning-hub/core/audio/generators'
import { formatNumber } from '@learning-hub/core/i18n/format-options'
import { type MixerState } from '@learning-hub/core/audio/mixer'
import { MAX_SAVED_MIXES, type SavedMix } from '@learning-hub/core/audio/layering/presets'
import {
  addSavedMix,
  applyMixToState,
  captureMix,
  parseSavedMixes,
  removeSavedMix,
} from '@learning-hub/core/audio/layering/saved-mixes'
import { readDeviceStorage, writeDeviceStorage } from '@/lib/device-storage'
import type { Translator } from '@learning-hub/core/i18n'
import { currentNumerals } from '@/lib/format'

const MIXES_KEY = 'ambient.mixes.v1'

export function SavedMixes({
  mixer,
  onApply,
  t,
  locale,
}: {
  mixer: MixerState
  onApply: (next: MixerState) => void
  t: Translator['t']
  locale: string
}) {
  const [mixes, setMixes] = useState<SavedMix[]>([])
  const [name, setName] = useState('')
  const [note, setNote] = useState<string | null>(null)
  const [confirming, setConfirming] = useState<string | null>(null)

  useEffect(() => {
    setMixes(parseSavedMixes(readDeviceStorage(MIXES_KEY)))
  }, [])

  const persist = (next: SavedMix[]) => {
    setMixes(next)
    return writeDeviceStorage(MIXES_KEY, JSON.stringify(next))
  }

  const saveCurrent = () => {
    const result = addSavedMix(mixes, captureMix(name, mixer))
    if (result.kind === 'refused') {
      setNote(
        result.reason === 'empty-name'
          ? t('l6.mix.refused.emptyName')
          : result.reason === 'no-channels'
            ? t('l6.mix.refused.noChannels')
            : t('l6.mix.refused.atCap', { max: MAX_SAVED_MIXES }),
      )
      return
    }
    const saved = name.trim()
    const stored = persist(result.mixes)
    setName('')
    setNote(
      stored
        ? t(result.replaced ? 'l6.mix.replaced' : 'l6.mix.saved', { name: saved })
        : t('l6.mix.storageFailed'),
    )
  }

  const apply = (mix: SavedMix) => {
    const applied = applyMixToState(
      mixer,
      mix,
      SOUND_GENERATORS.map((g) => g.id),
      () => Math.floor(Math.random() * 2 ** 31),
    )
    onApply(applied.state)
    const names = applied.missing.map((id) => {
      const generator = SOUND_GENERATORS.find((g) => g.id === id)
      return generator ? t(generator.nameKey) : id
    })
    setNote(
      names.length > 0
        ? `${t('l6.mix.applied', { name: mix.name })} ${t('l6.mix.missing', { sounds: names.join(', ') })}`
        : t('l6.mix.applied', { name: mix.name }),
    )
  }

  const remove = (mixName: string) => {
    persist(removeSavedMix(mixes, mixName))
    setConfirming(null)
    setNote(t('l6.mix.deleted', { name: mixName }))
  }

  return (
    <details className="group mt-2" data-testid="saved-mixes">
      <summary className="inline-flex cursor-pointer list-none items-center gap-1 rounded-lg px-2 py-1 text-11 font-medium text-neutral-600 hover:bg-neutral-100 dark:text-secondary dark:hover:bg-neutral-800 h-6 [@media(pointer:coarse)]:min-h-11">
        <BookmarkPlus className="h-3 w-3" />
        {t('l6.mix.title')}
      </summary>
      <div className="mt-2 space-y-2">
        <p className="text-11 text-tertiary">
          {t('l6.mix.count', {
            count: mixes.length,
            max: formatNumber(MAX_SAVED_MIXES, locale, undefined, currentNumerals()),
          })}
        </p>
        {mixes.length === 0 ? (
          <p className="text-11 text-tertiary">{t('l6.mix.empty')}</p>
        ) : (
          <ul className="space-y-1">
            {mixes.map((mix) => (
              <li key={mix.name} className="panel-inset flex items-center gap-2 px-2 py-1.5">
                <span className="min-w-0 flex-1 truncate text-xs text-neutral-800 dark:text-neutral-100">
                  {mix.name}
                </span>
                {confirming === mix.name ? (
                  <>
                    <span className="text-11 text-tertiary">
                      {t('l6.mix.confirmDelete', { name: mix.name })}
                    </span>
                    <button
                      type="button"
                      onClick={() => remove(mix.name)}
                      className="rounded px-2 py-0.5 text-11 text-status-danger-text hover:bg-neutral-200 dark:hover:bg-neutral-700"
                    >
                      {t('l6.mix.confirm')}
                    </button>
                    <button
                      type="button"
                      onClick={() => setConfirming(null)}
                      className="rounded px-2 py-0.5 text-11 hover:bg-neutral-200 dark:hover:bg-neutral-700"
                    >
                      {t('l6.mix.cancel')}
                    </button>
                  </>
                ) : (
                  <>
                    <button
                      type="button"
                      onClick={() => apply(mix)}
                      aria-label={t('l6.mix.applyLabel', { name: mix.name })}
                      className="rounded px-2 py-0.5 text-11 font-medium hover:bg-neutral-200 dark:hover:bg-neutral-700"
                    >
                      {t('l6.mix.apply')}
                    </button>
                    <button
                      type="button"
                      onClick={() => setConfirming(mix.name)}
                      aria-label={t('l6.mix.deleteLabel', { name: mix.name })}
                      className="rounded p-0.5 text-faint hover:bg-neutral-200 hover:text-neutral-700 dark:hover:bg-neutral-700 dark:hover:text-neutral-200 h-6 [@media(pointer:coarse)]:min-h-11 w-6 [@media(pointer:coarse)]:min-w-11"
                    >
                      <Trash2 className="h-3 w-3" />
                    </button>
                  </>
                )}
              </li>
            ))}
          </ul>
        )}
        <div className="flex items-center gap-1.5">
          <input
            type="text"
            value={name}
            maxLength={40}
            onChange={(e) => setName(e.target.value)}
            onKeyDown={(e) => {
              if (e.key === 'Enter') saveCurrent()
            }}
            aria-label={t('l6.mix.nameLabel')}
            placeholder={t('l6.mix.namePlaceholder')}
            className="h-7 flex-1 rounded-lg border border-neutral-300 bg-white px-2 text-xs dark:border-neutral-700 dark:bg-neutral-900"
          />
          <button
            type="button"
            onClick={saveCurrent}
            className="rounded-lg bg-emerald-600 px-2.5 py-1 text-11 font-medium text-white hover:bg-emerald-700"
          >
            {t('l6.mix.save')}
          </button>
        </div>
        {note && (
          <p className="text-11 text-tertiary" role="status">
            {note}
          </p>
        )}
        <p className="text-11 text-tertiary">{t('l6.mix.local')}</p>
        <p className="text-11 text-tertiary">{t('l6.mix.statement')}</p>
      </div>
    </details>
  )
}
