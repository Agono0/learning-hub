'use client'

/**
 * Deck preset controls (spec 10.101 RSD-001/DKC-002): choose a saved option set, apply it to this
 * deck, edit and save a named preset, or preview and confirm a reset to defaults.
 */
import React, { useEffect, useMemo, useState } from 'react'
import {
  DEFAULT_DECK_OPTIONS,
  mergeDeckOptions,
  toggleEasyWeekday,
  weekdayDisplayOrder,
  type DeckOptions,
} from '@learning-hub/core/deck-options/index'
import { MotionSurface } from '@/motion/MotionSurface'
import { DeckNotificationRoute } from './DeckNotificationRoute'
import { apiGet, apiSend } from '@/lib/transport'
import { useStoredSetting } from '@/lib/settings-store'
import { Button, Callout, SelectField, TextField } from '@/ui'
import { useAppTranslator } from '@/lib/use-app-translator'
import './decks-lane-catalogs'

interface Preset {
  id: number
  name: string
  isDefault: boolean
  options: DeckOptions
}
interface PresetsResponse {
  presets: Preset[]
}
interface Change {
  key: keyof DeckOptions
  current: unknown
  next: unknown
}

const weekSample = Date.UTC(2023, 0, 1)
const fieldLabel: Record<keyof DeckOptions, string> = {
  maxReviewsPerDay: 'l6.deckOptions.cap',
  maxIntervalDays: 'l6.deckOptions.maxInterval',
  newCardsIgnoreReviewCap: 'l6.deckOptions.ignoreCap',
  newCardOrder: 'l6.deckOptions.order',
  siblingHoldDays: 'l6.deckOptions.hold',
  easyWeekdays: 'l6.deckOptions.easyDays',
}

export function DeckPresetControls({
  deckId,
  deckOptions,
  presetId,
  onChanged,
}: {
  deckId: number
  deckOptions: Partial<DeckOptions>
  presetId: number | null
  onChanged: () => void
}) {
  const locale = useStoredSetting<string>('language.locale')
  const translator = useAppTranslator(locale)
  const { dir, locale: resolved } = translator
  const t = translator.t
  const [presets, setPresets] = useState<Preset[]>([])
  const [selected, setSelected] = useState('')
  const [name, setName] = useState('')
  const [cap, setCap] = useState('')
  const [interval, setInterval] = useState('')
  const [ignoreCap, setIgnoreCap] = useState(false)
  const [order, setOrder] = useState<'added' | 'random'>('added')
  const [hold, setHold] = useState('1')
  const [easy, setEasy] = useState(0)
  const [saving, setSaving] = useState(false)
  const [error, setError] = useState<string | null>(null)
  const [preview, setPreview] = useState<Change[] | null>(null)
  const [resetDone, setResetDone] = useState(false)

  const load = async () => {
    const result = await apiGet<PresetsResponse>('/api/deck-presets')
    setPresets(result.presets)
    return result
  }
  useEffect(() => {
    void load()
      .then((result) => {
        const current = result.presets.find((item) => item.id === presetId)
        if (current) {
          setSelected(String(current.id))
          setName(current.name)
          loadDraft(current.options)
        } else {
          loadDraft({ ...DEFAULT_DECK_OPTIONS, ...deckOptions })
        }
      })
      .catch(() => setError(t('l11b.preset.loadFailed')))
  }, [deckId])

  const preset = presets.find((candidate) => String(candidate.id) === selected)
  const weekStart = resolved === 'ar' ? 6 : 0
  const weekdayNames = useMemo(() => {
    const format = new Intl.DateTimeFormat(resolved, { weekday: 'short', timeZone: 'UTC' })
    return Array.from({ length: 7 }, (_, day) => format.format(weekSample + day * 86_400_000))
  }, [resolved])

  const loadDraft = (options: DeckOptions) => {
    setCap(options.maxReviewsPerDay == null ? '' : String(options.maxReviewsPerDay))
    setInterval(options.maxIntervalDays == null ? '' : String(options.maxIntervalDays))
    setIgnoreCap(options.newCardsIgnoreReviewCap)
    setOrder(options.newCardOrder)
    setHold(String(options.siblingHoldDays))
    setEasy(options.easyWeekdays)
  }
  const parseNumber = (value: string): number | null | undefined => {
    const trimmed = value.trim()
    if (trimmed === '') return null
    return /^\d+$/.test(trimmed) ? Number(trimmed) : undefined
  }
  const readDraft = (): DeckOptions | null => {
    const capValue = parseNumber(cap)
    const intervalValue = parseNumber(interval)
    const holdValue = parseNumber(hold)
    if (capValue === undefined || intervalValue === undefined || holdValue == null) {
      setError(t('l11b.preset.invalidNumber'))
      return null
    }
    const checked = mergeDeckOptions(DEFAULT_DECK_OPTIONS, {
      maxReviewsPerDay: capValue,
      maxIntervalDays: intervalValue,
      newCardsIgnoreReviewCap: ignoreCap,
      newCardOrder: order,
      siblingHoldDays: holdValue,
      easyWeekdays: easy,
    })
    if (!checked.ok) {
      const key = fieldLabel[checked.field]
      setError(`${t(key)}: ${checked.error}`)
      return null
    }
    return checked.options
  }

  const savePreset = async () => {
    const options = readDraft()
    if (!options) return
    if (!name.trim()) {
      setError(t('l11b.preset.nameRequired'))
      return
    }
    setSaving(true)
    setError(null)
    try {
      const saved = await apiSend<{ preset: Preset }>('/api/deck-presets', 'POST', {
        id: preset?.id,
        name: name.trim(),
        options,
      })
      await load()
      setSelected(String(saved.preset.id))
      setName(saved.preset.name)
    } catch (cause) {
      setError(cause instanceof Error ? cause.message : t('l11b.preset.saveFailed'))
    } finally {
      setSaving(false)
    }
  }

  const choosePreset = (raw: string) => {
    setSelected(raw)
    setPreview(null)
    setResetDone(false)
    setError(null)
    const selectedPreset = presets.find((candidate) => String(candidate.id) === raw)
    if (selectedPreset) {
      setName(selectedPreset.name)
      loadDraft(selectedPreset.options)
    } else {
      setName('')
      loadDraft({ ...DEFAULT_DECK_OPTIONS, ...deckOptions })
    }
  }

  const applyPreset = async () => {
    const options = readDraft()
    if (!options) return
    setSaving(true)
    setError(null)
    try {
      await apiSend(`/api/decks/${deckId}`, 'PATCH', { options, presetId: preset?.id ?? null })
      onChanged()
    } catch (cause) {
      setError(cause instanceof Error ? cause.message : t('l11b.preset.applyFailed'))
    } finally {
      setSaving(false)
    }
  }

  const showResetPreview = () => {
    const defaults =
      presets.find((candidate) => candidate.isDefault)?.options ?? DEFAULT_DECK_OPTIONS
    const current = { ...DEFAULT_DECK_OPTIONS, ...deckOptions }
    const keys: (keyof DeckOptions)[] = [
      'maxReviewsPerDay',
      'maxIntervalDays',
      'newCardsIgnoreReviewCap',
      'newCardOrder',
      'siblingHoldDays',
      'easyWeekdays',
    ]
    setPreview(
      keys.flatMap((key) =>
        current[key] === defaults[key] ? [] : [{ key, current: current[key], next: defaults[key] }],
      ),
    )
    setResetDone(false)
  }

  const reset = async () => {
    setSaving(true)
    setError(null)
    try {
      await apiSend(`/api/decks/${deckId}/reset-settings`, 'POST', {})
      setResetDone(true)
      setPreview(null)
      onChanged()
    } catch (cause) {
      setError(cause instanceof Error ? cause.message : t('l11b.preset.resetFailed'))
    } finally {
      setSaving(false)
    }
  }

  return (
    <MotionSurface
      id="decks.presets"
      className="space-y-3 rounded-lg border border-neutral-200 p-3 dark:border-(--hub-border)"
      dir={dir}
    >
      <div>
        <h3 className="text-sm font-medium text-strong">{t('l11b.preset.title')}</h3>
        <p className="text-xs text-secondary">{t('l11b.preset.hint')}</p>
      </div>
      <SelectField
        label={t('l11b.preset.choose')}
        value={selected}
        onChange={(event) => choosePreset(event.target.value)}
        disabled={saving}
      >
        <option value="">{t('l11b.preset.choosePlaceholder')}</option>
        {presets.map((item) => (
          <option key={item.id} value={String(item.id)}>
            {item.name}
            {item.isDefault ? ` (${t('l11b.preset.default')})` : ''}
          </option>
        ))}
      </SelectField>
      {preset ? (
        <p className="text-xs text-tertiary" aria-live="polite">
          {t('l11b.preset.selected', { name: preset.name })}
        </p>
      ) : null}
      <div className="grid gap-3 sm:grid-cols-2">
        <TextField
          label={t('l11b.preset.name')}
          value={name}
          onChange={(event) => setName(event.target.value)}
          maxLength={80}
        />
        <TextField
          label={t('l6.deckOptions.cap')}
          inputMode="numeric"
          placeholder={t('l6.deckOptions.noLimit')}
          value={cap}
          onChange={(event) => setCap(event.target.value)}
        />
        <TextField
          label={t('l6.deckOptions.maxInterval')}
          inputMode="numeric"
          placeholder={t('l6.deckOptions.noLimit')}
          value={interval}
          onChange={(event) => setInterval(event.target.value)}
        />
        <TextField
          label={t('l6.deckOptions.hold')}
          inputMode="numeric"
          value={hold}
          onChange={(event) => setHold(event.target.value)}
        />
        <SelectField
          label={t('l6.deckOptions.order')}
          value={order}
          onChange={(event) => setOrder(event.target.value === 'random' ? 'random' : 'added')}
        >
          <option value="added">{t('l6.deckOptions.orderAdded')}</option>
          <option value="random">{t('l6.deckOptions.orderRandom')}</option>
        </SelectField>
        <label className="flex items-center gap-2 text-sm text-secondary">
          <input
            type="checkbox"
            checked={ignoreCap}
            onChange={(event) => setIgnoreCap(event.target.checked)}
            disabled={cap.trim() === ''}
          />
          {t('l6.deckOptions.ignoreCap')}
        </label>
      </div>
      <fieldset className="space-y-2">
        <legend className="text-sm font-medium text-strong">{t('l6.deckOptions.easyDays')}</legend>
        <div className="flex flex-wrap gap-1.5">
          {weekdayDisplayOrder(weekStart).map((day) => (
            <button
              key={day}
              type="button"
              aria-pressed={(easy & (1 << day)) !== 0}
              onClick={() => setEasy((mask) => toggleEasyWeekday(mask, day))}
              className={`min-w-11 rounded-xl px-3 py-1.5 text-sm ${easy & (1 << day) ? 'bg-indigo-500 text-white' : 'bg-black/5 text-secondary dark:bg-white/10'}`}
            >
              {weekdayNames[day]}
            </button>
          ))}
        </div>
      </fieldset>
      <div className="flex flex-wrap gap-2">
        <Button variant="secondary" loading={saving} onClick={() => void savePreset()}>
          {t(preset ? 'l11b.preset.updatePreset' : 'l11b.preset.saveCurrent')}
        </Button>
        {preset ? (
          <Button variant="secondary" loading={saving} onClick={() => void applyPreset()}>
            {t('l11b.preset.apply')}
          </Button>
        ) : null}
      </div>
      <div className="space-y-2 border-t border-(--glass-border) pt-3">
        <p className="text-xs text-secondary">{t('l11b.preset.resetHint')}</p>
        <Button
          variant="secondary"
          disabled={saving || presets.length === 0}
          onClick={showResetPreview}
        >
          {t('l11b.preset.previewReset')}
        </Button>
        {preview ? (
          <div
            className="space-y-2"
            role="region"
            aria-live="polite"
            aria-label={t('l11b.preset.previewTitle')}
          >
            <h4 className="text-sm font-medium text-strong">{t('l11b.preset.previewTitle')}</h4>
            {preview.length ? (
              <ul className="list-inside list-disc space-y-1 text-sm text-secondary">
                {preview.map((change) => (
                  <li key={change.key}>
                    {t(fieldLabel[change.key])}: {display(change.current)} → {display(change.next)}
                  </li>
                ))}
              </ul>
            ) : (
              <p className="text-sm text-secondary">{t('l11b.preset.noChanges')}</p>
            )}
            <p className="text-xs text-tertiary">{t('l11b.preset.untouched')}</p>
            {preview.length ? (
              <Button variant="danger" loading={saving} onClick={() => void reset()}>
                {t('l11b.preset.confirmReset')}
              </Button>
            ) : null}
          </div>
        ) : null}
        {resetDone ? (
          <p role="status" className="text-sm text-status-success-text">
            {t('l11b.preset.resetDone')}
          </p>
        ) : null}
      </div>
      <div className="border-t border-neutral-200 pt-3 dark:border-(--hub-border)">
        <DeckNotificationRoute deckId={deckId} />
      </div>
      {error ? <Callout tone="danger">{error}</Callout> : null}
    </MotionSurface>
  )
}

function display(value: unknown): string {
  return value === null || value === undefined ? '—' : String(value)
}
