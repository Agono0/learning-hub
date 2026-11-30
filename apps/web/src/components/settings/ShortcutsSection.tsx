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
  DEFAULT_SHORTCUTS,
  detectConflicts,
  effectiveShortcuts,
  normalizeCombo,
  comboFromEvent,
  type ShortcutOverrides,
} from '@learning-hub/core'
import { loadShortcutOverrides, saveShortcutOverrides } from '@/lib/shortcut-overrides'
import { apiGet, apiSend } from '@/lib/transport'
import { Button } from '@/ui'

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
  return (
    <div className="rounded-xl border border-neutral-200 p-3 text-sm dark:border-(--hub-border)">
      <label className="flex items-center justify-between gap-3">
        <span>
          Single key shortcuts
          <span className="block text-xs text-tertiary">
            A bare letter acts only with a selection or a list focused, never while typing.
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
      setSingleKeyError('The setting did not save.')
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
        setRefused("That key can't be used as a shortcut. Try another, or Escape to cancel.")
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
    <div className="space-y-3">
      <SingleKeySwitch
        enabled={singleKey}
        busy={singleKeyBusy}
        error={singleKeyError}
        onChange={(next) => void saveSingleKey(next)}
      />
      <p className="label">Keyboard shortcuts (this device)</p>
      <p className="text-xs text-tertiary">
        Click a row's combo to capture a replacement; Escape cancels. Turn a shortcut off with the
        bell button. Conflicts name the other action.
      </p>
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
          return (
            <li key={binding.id} className="flex items-center justify-between gap-2 py-2">
              <div className="min-w-0">
                <p className="truncate text-neutral-700 dark:text-neutral-200">{binding.label}</p>
                {isConflicted && (
                  <p className="text-xs text-status-warning-text">
                    Same key as "{other?.label ?? 'another action'}". Rebind one of them.
                  </p>
                )}
              </div>
              <div className="flex shrink-0 items-center gap-2">
                <Button
                  variant={isRecording ? 'primary' : 'secondary'}
                  className="px-2 py-1 font-mono text-xs"
                  onClick={() => setCapturing(isRecording ? null : binding.id)}
                  aria-label={`Rebind ${binding.label}`}
                >
                  {isRecording ? 'Press a key…' : isOff ? 'Off' : combo}
                </Button>
                {!isOff && (
                  <Button
                    variant="ghost"
                    className="px-2 py-1 text-tertiary"
                    aria-label={`Turn off ${binding.label}`}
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
                    aria-label={`Reset ${binding.label} to the default`}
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
