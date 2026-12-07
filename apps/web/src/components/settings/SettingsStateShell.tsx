'use client'

/**
 * The settings shell's state rules (SET-2): announce, summarize and undo, restore, revert and sync.
 *
 * It listens to the one change event the settings store broadcasts, so every row, on every section,
 * gets the same behaviour without knowing about it:
 * - `core/state/announce` and `core/state/wording`: a polite live region says what changed and what
 *   it is now set to, and says nothing when the value did not change;
 * - `core/discover/summary`: the change is summarized in words and can be undone for a short window;
 * - `core/state/revert`: a risky row applies, then counts down in words and goes back unless kept;
 * - `core/state/restore`: restoring every default says how many will change, asks first, can export
 *   the current values, and keeps an undo;
 * - `core/state/sync`: when a write from another device or window meets a local write to the same
 *   row, the later one wins and this device is told if its own change lost.
 *
 * The clock is `Date.now`, so a test steps through every window with fake timers.
 */
import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react'
import Link from 'next/link'
import {
  SETTINGS_REGISTRY,
  type SettingDef,
  type SettingValue,
} from '@learning-hub/core/settings/registry'
import { A11Y_HOME_PATH } from '@learning-hub/core/discover/home'
import { sameValue } from '@learning-hub/core/discover/explain'
import {
  canUndo,
  summarizeChanges,
  undoChanges,
  type ChangeSummary,
} from '@learning-hub/core/discover/summary'
import {
  decodeValue,
  encodeAll,
  encodeDefaults,
  encodeValue,
  valueText,
} from '@learning-hub/core/settings/encoded-values'
import { changeAnnouncement } from '@learning-hub/core/state/announce'
import {
  exportBefore,
  planRestore,
  restoreConfirmation,
  restoreSummary,
  undoRestore,
  type RestorePlan,
} from '@learning-hub/core/state/restore'
import {
  confirmRevert,
  countdownText,
  extendRevert,
  openRevertWindow,
  shouldRevert,
  type RevertWindow,
} from '@learning-hub/core/state/revert'
import { mergeWrites, type SettingWrite } from '@learning-hub/core/state/sync'
import { Button, Modal } from '@/ui'
import { SETTINGS_CHANGED_EVENT, readStoredSetting, writeStoredSetting } from '@/lib/settings-store'
import { REMOTE_WRITES_EVENT, writeFromStorageEvent } from '@/lib/settings-remote'
import { getDeviceIdentity } from '@/lib/device'
import { useAppTranslator } from '@/lib/use-app-translator'

type T = (key: string, params?: Record<string, string | number>) => string

function readAll(): Record<string, SettingValue> {
  const out: Record<string, SettingValue> = {}
  for (const def of SETTINGS_REGISTRY.values()) out[def.id] = readStoredSetting(def.id)
  return out
}

function stateWord(def: SettingDef, value: SettingValue, t: T): string {
  return valueText(def, value, { on: t('a16.state.on'), off: t('a16.state.off') })
}

interface RiskyChange {
  id: string
  previous: SettingValue
  window: RevertWindow
}

interface LostNotice {
  id: string
  text: string
}

export function SettingsStateShell() {
  const { t } = useAppTranslator()
  const tRef = useRef(t)
  tRef.current = t
  const snapshot = useRef<Record<string, SettingValue>>({})
  const quiet = useRef(false)
  /** The row the live region's current sentence is about, so a quiet rewrite of it can withdraw it. */
  const announced = useRef<string | null>(null)
  const ledger = useRef<Map<string, SettingWrite>>(new Map())
  const baseline = useRef<Record<string, SettingValue>>({})
  const [message, setMessage] = useState('')
  const [summary, setSummary] = useState<ChangeSummary | null>(null)
  const [undoLabel, setUndoLabel] = useState('')
  const [risky, setRisky] = useState<RiskyChange | null>(null)
  const [lost, setLost] = useState<LostNotice[]>([])
  const [restore, setRestore] = useState<RestorePlan | null>(null)
  const [restoreUndoPlan, setRestoreUndoPlan] = useState<RestorePlan | null>(null)
  const [now, setNow] = useState(() => Date.now())

  /** Writes without announcing it as a reader's own change; the caller says what happened. */
  const writeQuietly = useCallback((id: string, value: SettingValue) => {
    quiet.current = true
    try {
      writeStoredSetting(id, value)
    } finally {
      quiet.current = false
    }
    snapshot.current[id] = readStoredSetting(id)
  }, [])

  // The first snapshot, after mount, so server and client markup agree.
  useEffect(() => {
    snapshot.current = readAll()
  }, [])

  // One clock for the countdown and the undo window.
  useEffect(() => {
    const timer = setInterval(() => setNow(Date.now()), 1000)
    return () => clearInterval(timer)
  }, [])

  // A change made on this screen.
  useEffect(() => {
    const onChange = (event: Event) => {
      const detail = (event as CustomEvent<{ id: string; announce?: boolean }>).detail
      const id = detail?.id
      const def = id ? SETTINGS_REGISTRY.get(id) : undefined
      if (!id || !def) return
      const previous = snapshot.current[id] ?? def.default
      const next = readStoredSetting(id)
      snapshot.current[id] = next
      if (quiet.current || sameValue(previous, next)) return
      const text = tRef.current
      const at = Date.now()
      const announcement = changeAnnouncement({
        label: text(def.labelKey),
        previous: stateWord(def, previous, text),
        next: stateWord(def, next, text),
      })
      // A caller that writes several settings and then says how many changed (a group reset, a
      // profile apply) marks its writes `announce: false`: the shell keeps the snapshot, the undo
      // and the risky-row handling, and leaves the one sentence to the control that did the burst.
      if (announcement && detail?.announce !== false) {
        announced.current = id
        setMessage(text(announcement.key, announcement.params))
      } else if (announcement && id === announced.current) {
        // The row this region was talking about has just been rewritten by a caller that states the
        // burst itself. Its sentence is superseded, not kept: leaving it up reads the old value of a
        // row the reader has already moved on from.
        announced.current = null
        setMessage('')
      }
      // Keep the values from before the first change of a burst, so one undo covers the burst.
      setSummary((open) => {
        const live = open !== null && canUndo(open, at)
        if (!live) baseline.current = {}
        if (!(id in baseline.current)) baseline.current[id] = previous
        const before = { ...snapshot.current, ...baseline.current }
        return summarizeChanges(before, snapshot.current, at)
      })
      setUndoLabel(text(def.labelKey))
      ledger.current.set(id, {
        device: getDeviceIdentity().deviceId || 'this-device',
        key: id,
        value: encodeValue(next),
        at,
      })
      if (def.risky) {
        setRisky((open) => ({
          id,
          previous: open && open.id === id ? open.previous : previous,
          window: openRevertWindow(at),
        }))
      }
    }
    window.addEventListener(SETTINGS_CHANGED_EVENT, onChange)
    return () => window.removeEventListener(SETTINGS_CHANGED_EVENT, onChange)
  }, [])

  // Writes from another device or window.
  useEffect(() => {
    const resolve = (writes: readonly SettingWrite[]) => {
      const text = tRef.current
      for (const remote of writes) {
        const def = SETTINGS_REGISTRY.get(remote.key)
        if (!def || def.scope === 'device') continue
        const mine = ledger.current.get(remote.key)
        const merged = mergeWrites(mine ? [mine, remote] : [remote])
        if (!merged || merged.winner !== remote) continue
        const value = decodeValue(def, remote.value)
        if (value === undefined) continue
        writeQuietly(remote.key, value)
        ledger.current.set(remote.key, remote)
        if (merged.conflicted) {
          const device =
            remote.device === 'other-window' ? text('s6a.sync.device.other') : remote.device
          const sentence = text('s6a.sync.lost', {
            label: text(def.labelKey),
            device,
            state: stateWord(def, value, text),
          })
          setLost((list) => [
            ...list.filter((n) => n.id !== remote.key),
            { id: remote.key, text: sentence },
          ])
          setMessage(sentence)
        }
      }
    }
    const onRemote = (event: Event) => resolve((event as CustomEvent<SettingWrite[]>).detail ?? [])
    const onStorage = (event: StorageEvent) => {
      const write = writeFromStorageEvent(event, Date.now())
      if (write) resolve([write])
    }
    window.addEventListener(REMOTE_WRITES_EVENT, onRemote)
    window.addEventListener('storage', onStorage)
    return () => {
      window.removeEventListener(REMOTE_WRITES_EVENT, onRemote)
      window.removeEventListener('storage', onStorage)
    }
  }, [writeQuietly])

  // A risky change goes back when its window closes unconfirmed.
  useEffect(() => {
    if (!risky || !shouldRevert(risky.window, now)) return
    const def = SETTINGS_REGISTRY.get(risky.id)
    writeQuietly(risky.id, risky.previous)
    if (def) setMessage(t('s6a.revert.reverted', { label: t(def.labelKey) }))
    setRisky(null)
  }, [risky, now, t, writeQuietly])

  const undo = () => {
    if (!summary) return
    const current = readAll()
    const next = undoChanges(current, summary, Date.now())
    for (const change of summary.changes) {
      const value = next[change.id]
      if (value !== undefined) writeQuietly(change.id, value)
    }
    setSummary(null)
    baseline.current = {}
    setRisky(null)
  }

  const openRestore = () => {
    const current = encodeAll(SETTINGS_REGISTRY, (def) => readStoredSetting(def.id))
    setRestore(planRestore(current, encodeDefaults(SETTINGS_REGISTRY)))
  }

  const exportCurrent = (plan: RestorePlan) => {
    if (typeof URL === 'undefined' || typeof URL.createObjectURL !== 'function') return
    const url = URL.createObjectURL(new Blob([exportBefore(plan)], { type: 'application/json' }))
    const link = document.createElement('a')
    link.href = url
    link.download = 'learning-hub-settings.json'
    link.click()
    URL.revokeObjectURL(url)
  }

  const confirmRestore = (plan: RestorePlan) => {
    for (const [id, text] of Object.entries(plan.writes)) {
      const def = SETTINGS_REGISTRY.get(id)
      const value = def ? decodeValue(def, text) : undefined
      if (value !== undefined) writeQuietly(id, value)
    }
    const done = restoreSummary(plan)
    setMessage(t(done.key, done.params))
    setRestoreUndoPlan(plan.changed.length > 0 ? plan : null)
    setRestore(null)
    setSummary(null)
    setRisky(null)
  }

  const undoTheRestore = (plan: RestorePlan) => {
    const snap = undoRestore(plan)
    for (const id of plan.changed) {
      const def = SETTINGS_REGISTRY.get(id)
      const value = def && snap[id] !== undefined ? decodeValue(def, snap[id]!) : undefined
      if (value !== undefined) writeQuietly(id, value)
    }
    setRestoreUndoPlan(null)
    setMessage(t('s6a.restore.undone', { count: plan.changed.length }))
  }

  const undoOpen = summary !== null && canUndo(summary, now)
  const revertDef = risky ? SETTINGS_REGISTRY.get(risky.id) : undefined
  const confirmation = restore ? restoreConfirmation(restore) : null
  const restoreRows = useMemo(
    () =>
      restore
        ? restore.changed.map((id) => {
            const def = SETTINGS_REGISTRY.get(id)
            return { id, def }
          })
        : [],
    [restore],
  )

  return (
    <section aria-label={t('s6a.shell.title')} data-settings-shell className="space-y-2">
      <div role="status" aria-live="polite" data-settings-announcer className="sr-only">
        {message}
      </div>

      {undoOpen && summary ? (
        <div
          data-settings-summary
          className="panel-inset flex items-center justify-between gap-3 p-3 text-sm"
        >
          <span>
            {summary.changes.length === 1
              ? `${t('s6a.shell.changed', { label: undoLabel })} · ${t('a11y.summary.one')}`
              : t('a11y.summary.many', { count: summary.changes.length })}
          </span>
          <Button variant="ghost" onClick={undo}>
            {t('a11y.summary.undo')}
          </Button>
        </div>
      ) : null}

      {risky && revertDef ? (
        <div
          role="alertdialog"
          aria-label={t('s6a.revert.title', { label: t(revertDef.labelKey) })}
          data-settings-revert
          className="panel-inset space-y-2 p-3 text-sm"
        >
          <p className="font-medium">{t('s6a.revert.title', { label: t(revertDef.labelKey) })}</p>
          <p>{t('s6a.revert.body')}</p>
          <p data-revert-countdown>
            {(() => {
              const c = countdownText(risky.window, now)
              return t(c.key, c.params)
            })()}
          </p>
          <div className="flex flex-wrap gap-2">
            <Button
              onClick={() => {
                // Kept: a confirmed window never reverts, so the countdown has nothing left to do.
                if (!shouldRevert(confirmRevert(risky.window), Date.now())) setRisky(null)
              }}
            >
              {t('a16.state.revertConfirm')}
            </Button>
            <Button
              variant="ghost"
              disabled={risky.window.extensions >= 2}
              onClick={() =>
                setRisky((open) =>
                  open ? { ...open, window: extendRevert(open.window, Date.now()) } : null,
                )
              }
            >
              {t('a16.state.revertExtend')}
            </Button>
          </div>
        </div>
      ) : null}

      {lost.map((notice) => (
        <div
          key={notice.id}
          data-settings-lost
          role="status"
          className="panel-inset flex items-center justify-between gap-3 p-3 text-sm"
        >
          <span>{notice.text}</span>
          <Button
            variant="ghost"
            onClick={() => setLost((list) => list.filter((n) => n.id !== notice.id))}
          >
            {t('s6a.sync.dismiss')}
          </Button>
        </div>
      ))}

      {restoreUndoPlan ? (
        <div
          data-settings-restored
          className="panel-inset flex items-center justify-between gap-3 p-3 text-sm"
        >
          <span>
            {(() => {
              const done = restoreSummary(restoreUndoPlan)
              return t(done.key, done.params)
            })()}
          </span>
          <Button variant="ghost" onClick={() => undoTheRestore(restoreUndoPlan)}>
            {t('a16.state.restoreUndo')}
          </Button>
        </div>
      ) : null}

      <div className="flex flex-wrap items-center gap-2">
        <Button variant="ghost" onClick={openRestore} data-settings-restore-open>
          {t('s6a.restore.action')}
        </Button>
        <Link href={A11Y_HOME_PATH} className="text-sm underline">
          {t('s6a.shell.accessibility')}
        </Link>
      </div>

      <Modal
        open={restore !== null}
        onClose={() => setRestore(null)}
        title={t('s6a.restore.title')}
        description={confirmation ? t(confirmation.key, confirmation.params) : undefined}
        closeLabel={t('s6a.restore.cancel')}
        footer={
          restore ? (
            <>
              <Button variant="ghost" onClick={() => setRestore(null)}>
                {t('s6a.restore.cancel')}
              </Button>
              <Button variant="ghost" onClick={() => exportCurrent(restore)}>
                {t('a16.state.exportBefore')}
              </Button>
              <Button
                disabled={restore.changed.length === 0}
                onClick={() => confirmRestore(restore)}
              >
                {t('s6a.restore.confirm')}
              </Button>
            </>
          ) : undefined
        }
      >
        {restore && restore.changed.length === 0 ? <p>{t('s6a.restore.nothing')}</p> : null}
        <ul className="space-y-1.5 text-sm">
          {restoreRows.map(({ id, def }) =>
            def && restore ? (
              <li key={id} data-restore-row={id}>
                {t('s6a.restore.listItem', {
                  label: t(def.labelKey),
                  from: stateWord(
                    def,
                    decodeValue(def, restore.snapshot[id] ?? '') ?? def.default,
                    t,
                  ),
                  to: stateWord(def, def.default, t),
                })}
              </li>
            ) : null,
          )}
        </ul>
      </Modal>
    </section>
  )
}
