'use client'

/**
 * Multi-channel ambient sound mixer (AMB-020, AMB-020.1, AMB-020.2).
 *
 * Replaces the single-preset SoundscapeBar: up to 8 channels play together,
 * each with its own volume slider, plus a master volume with mute and a
 * "Reset all" action. All state and rules (8-channel cap, tonal volume cap,
 * perceptual gain curve) live in `@learning-hub/core`; this component only
 * renders state and forwards changes. Playback runs through the shared
 * `ambientEngine` singleton, which owns the Web Audio graph.
 *
 * Persistence: mixer state is stored in localStorage under
 * `ambient.mixer.v1`; named scenes persist via the scenes table (slice 5c).
 * Locale comes from the app-level language.locale setting (slice 5d).
 */

import { formatAppPercent, currentNumerals } from '@/lib/format'
import { useCallback, useEffect, useMemo, useRef, useState } from 'react'
import { useStoredSetting } from '@/lib/settings-store'
import { Plus, RotateCcw, Save, Volume2, VolumeX, Waves, X } from 'lucide-react'
import { createDefaultScene } from '@learning-hub/core/ambient/scene'
import {
  MIXER_LIMITS,
  addChannel,
  createMixerState,
  removeChannel,
  replaceChannel,
  reseedChannels,
  resetChannels,
  setChannelVolume,
  setMasterVolume,
  toggleChannel,
} from '@learning-hub/core/audio/mixer'
import { SOUND_GENERATORS } from '@learning-hub/core/audio/generators'
import {
  TONAL_DISCLOSURE_KEYS,
  TONAL_VOLUME_CAP,
  applySafetyCapsToMixer,
  enforceTonalMasterRule,
  isTonalSound,
} from '@learning-hub/core/audio/safety'
import {
  loudMarker,
  rememberOutputVolume,
  volumeForOutput,
} from '@learning-hub/core/audio/volume-safety'
import { formatNumber } from '@learning-hub/core/i18n/format-options'
import { type MixerState } from '@learning-hub/core/audio/mixer'
import { type OutputProfiles } from '@learning-hub/core/audio/volume-safety'
import { type SoundFamily } from '@learning-hub/core/audio/generators/types'
import type { OutputKind } from '@learning-hub/core/audio'
import { ambientEngine } from '@/lib/ambient-engine'
import {
  detectOutputKind,
  loadOutputProfiles,
  saveOutputProfiles,
  watchOutputChanges,
} from '@/lib/output-profile'
import { apiSend } from '@/lib/transport'
import { writeDeviceStorage } from '@/lib/device-storage'
import { useAppTranslator } from '@/lib/use-app-translator'
import { SavedMixes } from './SavedMixes'
import { soundFamilyOrder } from './sound-family-order'
import { accepted } from '@learning-hub/core/audio/layering/layer-switch'
import './ambient-lane-catalogs'

const STORAGE_KEY = 'ambient.mixer.v1'

/** Restores the saved mixer, tolerating corrupt or stale payloads. */
function loadMixer(): MixerState {
  if (typeof window === 'undefined') return createMixerState()
  try {
    const raw = window.localStorage.getItem(STORAGE_KEY)
    if (!raw) return createMixerState()
    const parsed = JSON.parse(raw) as MixerState
    // Safety caps are re-applied on load so an old save can never exceed
    // the tonal cap or master ceiling (AMB-105).
    return applySafetyCapsToMixer({ ...createMixerState(), ...parsed })
  } catch {
    return createMixerState()
  }
}

export function MixerPanel({ className = '' }: { className?: string }) {
  // App-level interface language (language.locale setting; live, SET-006).
  const locale = useStoredSetting<string>('language.locale')
  // User volume limit (ambient.volume-cap): the master slider never exceeds
  // it, so the engine's 0.8 hard cap stays the outer bound and this the
  // user's own ceiling (AMB-020 master rule + settings registry).
  const volumeCap = useStoredSetting<number>('ambient.volume-cap')
  const { t } = useAppTranslator(locale)

  const [mixer, setMixer] = useState<MixerState>(createMixerState)
  // True once the client mount has restored localStorage; avoids persisting
  // the default state over the saved one during SSR hydration.
  const hydrated = useRef(false)
  // Pending 9th-channel choice: the sound the user tried to add while full.
  // Output type and the two stored levels (AMB-2402). Profiles stay null
  // until the user moves the slider, so a first run never overrides a saved
  // master level.
  const [outputKind, setOutputKind] = useState<OutputKind>('unknown')
  const profiles = useRef<OutputProfiles | null>(null)
  const [pendingAdd, setPendingAdd] = useState<string | null>(null)
  // One channel switch a second (AMB-202 rule 7): a faster tap is ignored and says why.
  const lastSwitchAt = useRef(0)
  // Save-as-scene inline form state (AMB-020.5: presets live as scenes).
  const [savingAs, setSavingAs] = useState(false)
  const [sceneName, setSceneName] = useState('')
  const [saveNote, setSaveNote] = useState<string | null>(null)

  const saveAsScene = async () => {
    const name = sceneName.trim()
    if (!name) return
    const scene = createDefaultScene(
      typeof crypto !== 'undefined' && 'randomUUID' in crypto
        ? crypto.randomUUID()
        : `scene-${Date.now()}`,
      name,
    )
    scene.mixer = mixer
    try {
      await apiSend('/api/scenes', 'POST', scene)
      setSaveNote(t('audio.mixer.sceneSaved'))
      setSavingAs(false)
      setSceneName('')
    } catch {
      setSaveNote(t('audio.mixer.sceneSaveFailed'))
    }
    setTimeout(() => setSaveNote(null), 3000)
  }

  useEffect(() => {
    // Fresh seeds per session so restored mixers do not audibly loop the
    // same texture as last time (AMB-100 rule 4).
    setMixer(reseedChannels(loadMixer(), () => Math.floor(Math.random() * 2 ** 31)))
    hydrated.current = true
  }, [])

  // Follow the output: switching to another output applies its own level
  // through the engine's ramp (AMB-2402 rule 3). The note in the panel names
  // which level is active.
  const kindRef = useRef<OutputKind>('unknown')
  const mixerRef = useRef(mixer)
  mixerRef.current = mixer
  useEffect(() => {
    profiles.current = loadOutputProfiles()
    let live = true
    const refresh = () =>
      void detectOutputKind().then((kind) => {
        if (!live) return
        // No side effects inside a state updater: compare against a ref.
        if (kindRef.current !== kind && profiles.current) {
          setMixer(setMasterVolume(mixerRef.current, volumeForOutput(profiles.current, kind)))
        }
        kindRef.current = kind
        setOutputKind(kind)
      })
    refresh()
    const stop = watchOutputChanges(refresh)
    return () => {
      live = false
      stop()
    }
  }, [])

  /** Master slider change: also remembered for the active output. */
  const changeMaster = (value: number) => {
    const next = Math.min(value, volumeCap)
    update(setMasterVolume(mixer, next))
    if (next > 0) {
      const base = profiles.current ?? { headphones: next, speakers: null }
      profiles.current = rememberOutputVolume(base, outputKind, next)
      if (!saveOutputProfiles(profiles.current)) setSaveNote(t('storage.failure.write'))
    }
  }

  const marker = loudMarker(mixer.masterVolume)
  const percentLabel = `${formatNumber(Math.round(mixer.masterVolume * 100), locale, undefined, currentNumerals())}%`
  const profileNote =
    outputKind === 'headphones'
      ? t('audio.volume.profileHeadphones')
      : outputKind === 'speakers'
        ? t('audio.volume.profileSpeakers')
        : t('audio.volume.profileUnknown')

  // Forward every state change to the engine and persist it.
  useEffect(() => {
    if (!hydrated.current) return
    writeDeviceStorage(STORAGE_KEY, JSON.stringify(mixer))
    void ambientEngine.applyMixer(mixer)
  }, [mixer])

  const activeCount = mixer.channels.filter((c) => c.on).length
  const tonalLowered = enforceTonalMasterRule(mixer).lowered

  const update = useCallback((next: MixerState) => setMixer(next), [])

  const handleAdd = (sound: string) => {
    const generator = SOUND_GENERATORS.find((g) => g.id === sound)
    if (!generator) return
    const channel = {
      sound,
      volume: generator.defaultVolume,
      on: true,
      seed: Math.floor(Math.random() * 2 ** 31),
    }
    const result = addChannel(mixer, channel)
    if (result.kind === 'added') {
      update(result.state)
      setPendingAdd(null)
    } else {
      // Mixer full: ask which channel the new sound should replace (rule:
      // never silently drop a playing channel).
      setPendingAdd(sound)
    }
  }

  const volumePercent = (v: number) =>
    `${formatNumber(Math.round(v * 100), locale, undefined, currentNumerals())}%`

  const familyOrder = useMemo(() => soundFamilyOrder(SOUND_GENERATORS), [])

  const generatorsByFamily = useMemo(() => {
    const grouped = new Map<SoundFamily, typeof SOUND_GENERATORS>()
    for (const family of familyOrder) {
      grouped.set(
        family,
        SOUND_GENERATORS.filter((g) => g.family === family),
      )
    }
    return grouped
  }, [])

  const usedSounds = new Set(mixer.channels.map((c) => c.sound))

  return (
    <div
      className={`rounded-xl border border-neutral-200 bg-white/70 p-3.5 backdrop-blur dark:border-(--hub-border) dark:bg-(--hub-panel)/70 ${className}`}
      role="group"
      aria-label={t('audio.mixer.title')}
    >
      <div className="mb-2.5 flex flex-wrap items-center justify-between gap-3">
        <div className="flex items-center gap-2">
          <Waves
            className={`h-4 w-4 ${activeCount > 0 ? 'animate-pulse text-status-success-text' : 'text-faint'}`}
          />
          <span className="text-xs font-semibold uppercase tracking-wider text-neutral-600 dark:text-secondary">
            {t('audio.mixer.title')}
          </span>
          {activeCount > 0 && (
            <span className="inline-flex items-center rounded bg-emerald-100 px-1.5 py-0.5 text-10 font-medium text-emerald-800 dark:bg-emerald-950/60 dark:text-status-success-text">
              <bdi dir="ltr">
                {formatNumber(activeCount, locale, undefined, currentNumerals())}/
                {formatNumber(MIXER_LIMITS.maxChannels, locale, undefined, currentNumerals())}
              </bdi>
            </span>
          )}
        </div>

        {/* Master volume, mute, reset (AMB-020.2). */}
        <div className="flex items-center gap-3">
          <div className="flex items-center gap-1.5 text-xs text-tertiary">
            <button
              type="button"
              onClick={() =>
                update(
                  setMasterVolume(mixer, mixer.masterVolume > 0 ? 0 : Math.min(0.5, volumeCap)),
                )
              }
              aria-label={t('audio.mixer.master')}
              className="rounded p-0.5 h-6 w-6 [@media(pointer:coarse)]:min-h-11 [@media(pointer:coarse)]:min-w-11 hover:bg-neutral-200 dark:hover:bg-neutral-700"
            >
              {mixer.masterVolume > 0 ? (
                <Volume2 className="h-3.5 w-3.5" />
              ) : (
                <VolumeX className="h-3.5 w-3.5" />
              )}
            </button>
            {/* The "loud" marker is a description, never a warning: it does not
                snap or block the slider and no prompt ever follows it
                (AMB-2403). The same text is the slider's value description. */}
            <span className="group relative inline-flex items-center">
              <input
                type="range"
                min={0}
                max={volumeCap}
                step={0.01}
                value={Math.min(mixer.masterVolume, volumeCap)}
                onChange={(e) => changeMaster(Number(e.target.value))}
                className="h-1.5 w-16 cursor-pointer accent-(--ac-strong)"
                aria-label={t('audio.mixer.master')}
                aria-valuetext={
                  marker.above
                    ? t('audio.volume.loudValue', { percent: percentLabel })
                    : t('audio.volume.quietValue', { percent: percentLabel })
                }
                title={profileNote}
              />
              {marker.visible && (
                <span
                  aria-hidden="true"
                  className="pointer-events-none absolute top-[-4px] h-2.5 w-px bg-neutral-400 dark:bg-neutral-500"
                  style={{ insetInlineStart: `${formatAppPercent(marker.position)}` }}
                >
                  <span className="absolute -top-3 -translate-x-1/2 whitespace-nowrap text-9 text-tertiary opacity-0 group-focus-within:opacity-100 group-hover:opacity-100">
                    {t('audio.volume.loud')}
                  </span>
                </span>
              )}
            </span>
            <span className="w-7 text-end text-11 tabular-nums">
              {volumePercent(mixer.masterVolume)}
            </span>
          </div>
          <button
            type="button"
            onClick={() => setSavingAs((s) => !s)}
            className="inline-flex items-center gap-1 rounded-lg px-2 py-1 h-6 [@media(pointer:coarse)]:min-h-11 text-11 text-neutral-600 hover:bg-neutral-100 dark:text-secondary dark:hover:bg-neutral-800"
          >
            <Save className="h-3 w-3" />
            {t('audio.mixer.saveAsScene')}
          </button>
          <button
            type="button"
            onClick={() => update(resetChannels(mixer))}
            className="inline-flex items-center gap-1 rounded-lg px-2 py-1 h-6 [@media(pointer:coarse)]:min-h-11 text-11 text-neutral-600 hover:bg-neutral-100 dark:text-secondary dark:hover:bg-neutral-800"
          >
            <RotateCcw className="h-3 w-3" />
            {t('audio.mixer.resetAll')}
          </button>
        </div>
      </div>

      {/* Two plain sentences, shown in place. It states that the app only
          controls its own sound and makes no claim about hearing (AMB-2406). */}
      <p className="text-11 text-tertiary">{t('audio.volume.limitNote')}</p>

      {tonalLowered && (
        <p className="mb-2 rounded-lg bg-amber-50 px-2.5 py-1.5 text-11 text-amber-800 dark:bg-amber-950/40 dark:text-amber-300">
          {t('audio.mixer.loweredForTonal')}
        </p>
      )}

      {savingAs && (
        <div className="mb-2 flex items-center gap-1.5">
          <input
            type="text"
            value={sceneName}
            onChange={(e) => setSceneName(e.target.value)}
            onKeyDown={(e) => {
              if (e.key === 'Enter') void saveAsScene()
            }}
            placeholder={t('audio.mixer.sceneNamePlaceholder')}
            className="h-7 flex-1 rounded-lg border border-neutral-300 bg-white px-2 text-xs dark:border-neutral-700 dark:bg-neutral-900"
          />
          <button
            type="button"
            onClick={() => void saveAsScene()}
            className="rounded-lg bg-emerald-700 px-2.5 py-1 text-11 font-medium text-white hover:bg-emerald-800"
          >
            {t('audio.mixer.saveAsScene')}
          </button>
        </div>
      )}
      {saveNote && <p className="mb-2 text-11 text-tertiary">{saveNote}</p>}

      {/* Channel rows: toggle, name, volume, remove. */}
      {mixer.channels.length > 0 && (
        <ul className="mb-2 space-y-1.5">
          {mixer.channels.map((channel) => {
            const generator = SOUND_GENERATORS.find((g) => g.id === channel.sound)
            const tonal = isTonalSound(channel.sound)
            // Tonal channels cap below the global maximum (AMB-105 rule 1).
            const max = tonal ? TONAL_VOLUME_CAP : 1
            return (
              <li key={channel.sound} className="panel-inset flex items-center gap-2 px-2 py-1.5">
                <button
                  type="button"
                  onClick={() => {
                    const now = Date.now()
                    if (!accepted(now - lastSwitchAt.current)) {
                      setSaveNote(t('l6.mix.switchWait'))
                      setTimeout(() => setSaveNote(null), 3000)
                      return
                    }
                    lastSwitchAt.current = now
                    update(toggleChannel(mixer, channel.sound, !channel.on))
                  }}
                  aria-pressed={channel.on}
                  aria-label={generator ? t(generator.nameKey) : channel.sound}
                  className={`grid h-6 w-6 shrink-0 [@media(pointer:coarse)]:min-h-11 [@media(pointer:coarse)]:min-w-11 place-items-center`}
                >
                  <span
                    aria-hidden
                    className={`block h-2.5 w-2.5 rounded-full transition-colors ${
                      channel.on ? 'bg-emerald-500' : 'bg-neutral-300 dark:bg-neutral-600'
                    }`}
                  />
                </button>
                <span
                  className={`w-28 truncate text-xs ${channel.on ? 'text-neutral-800 dark:text-neutral-100' : 'text-faint'}`}
                  title={generator ? t(generator.descriptionKey) : undefined}
                >
                  {generator ? t(generator.nameKey) : channel.sound}
                </span>
                <input
                  type="range"
                  min={0}
                  max={max}
                  step={0.01}
                  value={Math.min(channel.volume, max)}
                  disabled={!channel.on}
                  onChange={(e) =>
                    update(setChannelVolume(mixer, channel.sound, Number(e.target.value)))
                  }
                  className="h-1.5 flex-1 cursor-pointer accent-(--ac-strong) disabled:opacity-40"
                  aria-label={`${generator ? t(generator.nameKey) : channel.sound} volume`}
                />
                <span className="w-8 text-end text-11 tabular-nums text-tertiary">
                  {volumePercent(channel.volume)}
                </span>
                {tonal && (
                  <span
                    className="rounded bg-indigo-100 px-1 py-0.5 text-9 font-medium text-ac-text dark:bg-indigo-950/60 dark:text-indigo-300"
                    title={`${t(TONAL_DISCLOSURE_KEYS.effect)} ${t(TONAL_DISCLOSURE_KEYS.notMedical)} ${t(TONAL_DISCLOSURE_KEYS.headphones)}`}
                  >
                    {t(TONAL_DISCLOSURE_KEYS.headphonesRecommended)}
                  </span>
                )}
                <button
                  type="button"
                  onClick={() => update(removeChannel(mixer, channel.sound))}
                  aria-label={`Remove ${generator ? t(generator.nameKey) : channel.sound}`}
                  className="rounded p-0.5 h-6 w-6 [@media(pointer:coarse)]:min-h-11 [@media(pointer:coarse)]:min-w-11 text-faint hover:bg-neutral-200 hover:text-neutral-700 dark:hover:bg-neutral-700 dark:hover:text-neutral-200"
                >
                  <X className="h-3 w-3" />
                </button>
              </li>
            )
          })}
        </ul>
      )}

      {/* 9th-channel choice: which playing sound should be replaced. */}
      {pendingAdd && (
        <div className="mb-2 rounded-lg border border-amber-200 bg-amber-50 p-2 text-11 text-amber-900 dark:border-amber-900/50 dark:bg-amber-950/40 dark:text-amber-200">
          <p className="mb-1.5">
            {t('audio.mixer.replacePrompt', {
              max: MIXER_LIMITS.maxChannels,
              incoming: t(SOUND_GENERATORS.find((g) => g.id === pendingAdd)?.nameKey ?? pendingAdd),
            })}
          </p>
          <div className="flex flex-wrap gap-1">
            {mixer.channels.map((c) => (
              <button
                key={c.sound}
                type="button"
                onClick={() => {
                  const incoming = SOUND_GENERATORS.find((g) => g.id === pendingAdd)
                  if (!incoming) return
                  update(
                    replaceChannel(mixer, c.sound, {
                      sound: pendingAdd,
                      volume: incoming.defaultVolume,
                      on: true,
                      seed: Math.floor(Math.random() * 2 ** 31),
                    }),
                  )
                  setPendingAdd(null)
                }}
                className="rounded bg-white px-2 py-0.5 h-6 [@media(pointer:coarse)]:min-h-11 text-amber-900 shadow-sm hover:bg-amber-100 dark:bg-neutral-800 dark:text-amber-200"
              >
                {t(SOUND_GENERATORS.find((g) => g.id === c.sound)?.nameKey ?? c.sound)}
              </button>
            ))}
            <button
              type="button"
              onClick={() => setPendingAdd(null)}
              aria-label={t('focus.block.remove')}
              className="rounded px-2 py-0.5 h-6 w-6 [@media(pointer:coarse)]:min-h-11 [@media(pointer:coarse)]:min-w-11 hover:bg-amber-100 dark:hover:bg-amber-900/40"
            >
              <X className="h-3 w-3" aria-hidden />
            </button>
          </div>
        </div>
      )}

      {/* Sound picker, grouped by family. */}
      <details className="group">
        <summary className="inline-flex cursor-pointer list-none items-center gap-1 rounded-lg px-2 py-1 h-6 [@media(pointer:coarse)]:min-h-11 text-11 font-medium text-neutral-600 hover:bg-neutral-100 dark:text-secondary dark:hover:bg-neutral-800">
          <Plus className="h-3 w-3" />
          {t('audio.mixer.addSound')}
        </summary>
        <div className="mt-2 space-y-2">
          {familyOrder.map((family) => (
            <div key={family}>
              <p className="mb-1 text-10 font-semibold uppercase tracking-wider text-faint">
                {t(`audio.family.${family}`)}
              </p>
              <div className="grid grid-cols-2 gap-1.5 sm:grid-cols-3 md:grid-cols-4">
                {generatorsByFamily.get(family)?.map((generator) => {
                  const used = usedSounds.has(generator.id)
                  return (
                    <button
                      key={generator.id}
                      type="button"
                      disabled={used}
                      onClick={() => handleAdd(generator.id)}
                      title={t(generator.descriptionKey)}
                      className={`rounded-lg px-2.5 py-1.5 text-start text-xs transition-colors ${
                        used
                          ? 'cursor-default bg-emerald-500/10 font-medium text-emerald-700 dark:text-emerald-300'
                          : 'bg-neutral-100 text-neutral-700 hover:bg-neutral-200 dark:bg-neutral-800 dark:text-secondary dark:hover:bg-neutral-700'
                      }`}
                    >
                      <div className="truncate font-medium">{t(generator.nameKey)}</div>
                    </button>
                  )
                })}
              </div>
            </div>
          ))}
        </div>
      </details>
      <SavedMixes mixer={mixer} onApply={update} t={t} locale={locale} />
    </div>
  )
}
