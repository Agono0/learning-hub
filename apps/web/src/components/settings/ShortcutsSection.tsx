'use client'

/**
 * Shortcuts settings section (S3-35) — the task-shortcut map, per-device:
 * each row shows its effective combo, a capture button records the next
 * keypress, conflicts flag both rows (core `detectConflicts`), and reset
 * clears overrides one at a time (calm, per-row). Persisted via
 * `@/lib/shortcut-overrides` (device-local — no settings column needed).
 */
import React, { useEffect, useRef, useState } from 'react'
import { BellOff, RotateCcw } from 'lucide-react'
import {
  detectConflicts,
  effectiveShortcuts,
  comboFromEvent,
} from '@learning-hub/core/tasks/shortcuts'
import { DEFAULT_SHORTCUTS, normalizeCombo, type ShortcutOverrides } from '@learning-hub/core/tasks'
import { loadShortcutOverrides, saveShortcutOverrides } from '@/lib/shortcut-overrides'
import { apiGet, apiSend } from '@/lib/transport'
import { Button } from '@/ui'
import { useAppTranslator } from '@/lib/use-app-translator'
import './settings-lane-catalogs'

/** The combo currently being captured (the settings row awaiting a key). */
type Capturing = string | null

/** The Single key shortcuts switch (spec 04 PGS-305 rule 1). */
export function SingleKeySwitch({
  enabled,
  busy = false,
  error = null,
  onChange,
}: {
  enabled: boolean
  busy?: boolean
  error?: string | null
  onChange: (next: boolean) => void
}) {
  const { t } = useAppTranslator()
  return (
    <div className="rounded-xl border border-neutral-200 p-3 text-sm dark:border-(--hub-border)">
      <label className="flex items-center justify-between gap-3 py-0.5 [@media(pointer:coarse)]:min-h-11">
        <span>
          {t('settings.shortcuts.singleKey.title')}
          <span className="block text-xs text-tertiary">
            {t('settings.shortcuts.singleKey.hint')}
          </span>
        </span>
        <input
          type="checkbox"
          data-testid="single-key-shortcuts"
          checked={enabled}
          disabled={busy}
          onChange={(e) => onChange(e.target.checked)}
        />
      </label>
      {error ? (
        <p role="alert" className="mt-1 text-xs text-status-warning-text">
          {error}
        </p>
      ) : null}
    </div>
  )
}

export function ShortcutsSection() {
  const { t } = useAppTranslator()
  const [overrides, setOverrides] = useState<ShortcutOverrides>({})
  const [singleKey, setSingleKey] = useState(true)
  const [singleKeyBusy, setSingleKeyBusy] = useState(false)
  const [singleKeyError, setSingleKeyError] = useState<string | null>(null)
  const [capturing, setCapturing] = useState<Capturing>(null)
  const [refused, setRefused] = useState<string | null>(null)
  const captureRef = useRef<Capturing>(null)

  // Device-local read on mount (hydration-safe: SSR shows defaults).
  useEffect(() => {
    setOverrides(loadShortcutOverrides())
  }, [])

  // The setting lives on the account, not the device, so it is read and written through the API.
  useEffect(() => {
    let live = true
    apiGet<{ settings?: { singleKeyShortcuts?: boolean } }>('/api/settings')
      .then((body) => {
        if (live && body.settings?.singleKeyShortcuts !== undefined) {
          setSingleKey(body.settings.singleKeyShortcuts)
        }
      })
      .catch(() => {
        /* the switch keeps its default; the row below reports a failed save */
      })
    return () => {
      live = false
    }
  }, [])

  const saveSingleKey = async (next: boolean) => {
    setSingleKey(next)
    setSingleKeyBusy(true)
    setSingleKeyError(null)
    try {
      await apiSend<{ settings?: { singleKeyShortcuts?: boolean } }>('/api/settings', 'PUT', {
        singleKeyShortcuts: next,
      })
    } catch {
      setSingleKey(!next)
      setSingleKeyError(t('settings.shortcuts.saveFailed'))
    } finally {
      setSingleKeyBusy(false)
    }
  }

  const conflicts = new Set(detectConflicts(overrides))
  const effective = effectiveShortcuts(overrides)

  // Global capture listener while a row is recording.
  useEffect(() => {
    captureRef.current = capturing
    if (capturing === null) return
    const onKey = (event: KeyboardEvent) => {
      if (event.key === 'Escape') {
        setCapturing(null)
        setRefused(null)
        return
      }
      // A lone modifier press is still choosing; wait for the real key.
      if (['Shift', 'Control', 'Alt', 'Meta'].includes(event.key)) return
      event.preventDefault()
      const combo = comboFromEvent(event)
      const clean = combo === null ? null : normalizeCombo(combo)
      if (clean === null) {
        // Say why nothing happened instead of staying silent.
        setRefused(t('settings.shortcuts.refused'))
        return
      }
      setRefused(null)
      const next = { ...loadShortcutOverrides(), [capturing]: clean }
      saveShortcutOverrides(next)
      setOverrides(next)
      setCapturing(null)
    }
    window.addEventListener('keydown', onKey)
    return () => window.removeEventListener('keydown', onKey)
  }, [capturing])

  return (
    <div id="settings-shortcuts" className="scroll-mt-32 space-y-3 md:scroll-mt-24">
      <SingleKeySwitch
        enabled={singleKey}
        busy={singleKeyBusy}
        error={singleKeyError}
        onChange={(next) => void saveSingleKey(next)}
      />
      <p className="label">{t('settings.shortcuts.heading')}</p>
      <p className="text-xs text-tertiary">{t('settings.shortcuts.hint')}</p>
      {refused !== null && (
        <p role="status" className="text-xs text-status-warning-text">
          {refused}
        </p>
      )}
      <ul className="divide-y divide-neutral-200 text-sm dark:divide-(--hub-border)">
        {DEFAULT_SHORTCUTS.map((binding) => {
          const combo = effective[binding.id] ?? binding.defaultCombo
          const isOff = combo === ''
          const isConflicted = conflicts.has(binding.id)
          const other = isConflicted
            ? DEFAULT_SHORTCUTS.find((b) => b.id !== binding.id && effective[b.id] === combo)
            : undefined
          const isRecording = capturing === binding.id
          const isOverridden = overrides[binding.id] !== undefined
          const shown = isRecording
            ? t('settings.shortcuts.recording')
            : isOff
              ? t('settings.shortcuts.off')
              : combo
          return (
            <li key={binding.id} className="flex items-center justify-between gap-2 py-2">
              <div className="min-w-0">
                <p className="truncate text-neutral-700 dark:text-neutral-200">
                  {t(`settings.shortcuts.binding.${binding.id}`)}
                </p>
                {isConflicted && (
                  <p className="text-xs text-status-warning-text">
                    {t('settings.shortcuts.conflict', {
                      other: other
                        ? t(`settings.shortcuts.binding.${other.id}`)
                        : t('settings.shortcuts.otherAction'),
                    })}
                  </p>
                )}
              </div>
              <div className="flex shrink-0 items-center gap-2">
                <Button
                  variant={isRecording ? 'primary' : 'secondary'}
                  className="px-2 py-1 font-mono text-xs"
                  onClick={() => setCapturing(isRecording ? null : binding.id)}
                  // The visible text leads the name, so a voice-control user who says what the button
                  // shows reaches it (WCAG 2.5.3, axe label-content-name-mismatch).
                  aria-label={t('settings.shortcuts.rebind', {
                    key: shown,
                    action: t(`settings.shortcuts.binding.${binding.id}`),
                  })}
                >
                  {shown}
                </Button>
                {!isOff && (
                  <Button
                    variant="ghost"
                    className="px-2 py-1 text-tertiary"
                    aria-label={t('settings.shortcuts.turnOff', {
                      action: t(`settings.shortcuts.binding.${binding.id}`),
                    })}
                    onClick={() => {
                      const next = { ...loadShortcutOverrides(), [binding.id]: '' }
                      saveShortcutOverrides(next)
                      setOverrides(next)
                    }}
                  >
                    <BellOff className="size-3.5" aria-hidden />
                  </Button>
                )}
                {isOverridden && (
                  <Button
                    variant="ghost"
                    className="px-2 py-1 text-tertiary"
                    aria-label={t('settings.shortcuts.reset', {
                      action: t(`settings.shortcuts.binding.${binding.id}`),
                    })}
                    onClick={() => {
                      const { [binding.id]: _dropped, ...rest } = loadShortcutOverrides()
                      saveShortcutOverrides(rest)
                      setOverrides(rest)
                    }}
                  >
                    <RotateCcw className="size-3.5" aria-hidden />
                  </Button>
                )}
              </div>
            </li>
          )
        })}
      </ul>
    </div>
  )
}

export default ShortcutsSection
