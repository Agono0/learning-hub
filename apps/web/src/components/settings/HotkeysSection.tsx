'use client'

/**
 * Settings > Hotkeys: every command in the registry with its effective
 * hotkey. Per row: record a new combo (chords supported), see conflicts, reset
 * to default, or remove the hotkey. Footer: export / import as JSON and reset
 * all. Stored per device (`lh:hotkeys:v2`). Rows for commands nobody has
 * registered a handler for yet are shown dimmed with "Not available yet" so
 * the full map is always visible and editable.
 */
import React, { useMemo, useRef, useState, useSyncExternalStore } from 'react'
import { RotateCcw, X } from 'lucide-react'
import {
  checkBinding,
  effectiveKeymap,
  findKeymapConflicts,
  parseKeymapFile,
  pruneOverrides,
  serializeKeymapFile,
} from '@learning-hub/core/commands/keymap'
import { HOTKEY_PRESETS, getPreset, matchingPreset } from '@learning-hub/core/commands/presets'
import { cheatSheetMarkdown } from '@learning-hub/core/commands/cheatsheet'
import { formatHotkey } from '@learning-hub/core/commands/hotkeys'
import { fuzzyMatch } from '@learning-hub/core/commands/fuzzy'
import type { KeyEventLike } from '@learning-hub/core/commands/hotkeys'
import { commandBus } from '@/lib/command-bus'
import {
  EMPTY_RECORDER,
  finishRecording,
  recordKey,
  type RecorderState,
} from '@/lib/hotkey-recorder'
import { setOverrides } from '@/lib/hotkey-store'
import { detectPlatform } from '@/lib/platform'
import { useOverrides } from '@/lib/use-hotkeys'
import { useStoredSetting } from '@/lib/settings-store'
import { Button } from '@/ui'
import { useAppTranslator } from '@/lib/use-app-translator'
import { writeClipboardText } from '@/lib/clipboard'
import './settings-lane-catalogs'

type ProblemKey = 'invalid' | 'reserved' | 'bare-key-in-field' | 'too-long'

export function HotkeysSection() {
  const locale = useStoredSetting<string>('language.locale')
  const { t } = useAppTranslator(locale)
  const overrides = useOverrides()
  const version = useSyncExternalStore(
    (l) => commandBus.subscribe(l),
    () => commandBus.snapshot(),
    () => 0,
  )
  const [filter, setFilter] = useState('')
  const [recording, setRecording] = useState<string | null>(null)
  const [recorder, setRecorder] = useState<RecorderState>(EMPTY_RECORDER)
  const [problem, setProblem] = useState<{ id: string; key: ProblemKey } | null>(null)
  const [notice, setNotice] = useState<string | null>(null)
  const fileRef = useRef<HTMLInputElement | null>(null)
  const platform = detectPlatform()

  const defs = useMemo(() => {
    // `version` is the store's snapshot count: it re-runs this when a definition is added, it is not
    // an input to the list.
    void version
    return commandBus.all()
  }, [version])
  const keymap = useMemo(() => effectiveKeymap(defs, overrides), [defs, overrides])
  const conflicts = useMemo(() => findKeymapConflicts(defs, keymap), [defs, keymap])
  const conflictIds = useMemo(() => {
    const m = new Map<string, string[]>()
    for (const c of conflicts)
      for (const id of c.ids) m.set(id, [...(m.get(id) ?? []), ...c.ids.filter((o) => o !== id)])
    return m
  }, [conflicts])

  const rows = useMemo(() => {
    const q = filter.trim()
    return defs.filter((d) => q === '' || fuzzyMatch(q, t(d.titleKey)) !== null)
  }, [defs, filter, t])

  const stopRecording = () => {
    setRecording(null)
    setRecorder(EMPTY_RECORDER)
  }

  const commit = (id: string, hotkey: string) => {
    const check = checkBinding(defs, keymap, id, hotkey)
    if (!check.ok) {
      setProblem({ id, key: check.reason })
      stopRecording()
      return
    }
    setProblem(null)
    setOverrides(pruneOverrides(defs, { ...overrides, [id]: check.hotkey }))
    stopRecording()
  }

  const onRecordKey = (id: string, event: React.KeyboardEvent) => {
    if (event.key === 'Escape') {
      stopRecording()
      return
    }
    if (event.key === 'Tab') return // let focus move; the blur handler cancels
    event.preventDefault()
    event.stopPropagation()
    const out = recordKey(recorder, event.nativeEvent as KeyEventLike, platform)
    if (out.kind === 'ignored') return
    setRecorder(out.state)
    if (out.kind === 'commit') commit(id, out.hotkey)
  }

  const reset = (id: string) => {
    const { [id]: _drop, ...rest } = overrides
    setOverrides(rest)
    setProblem(null)
  }

  const exportFile = () => {
    const blob = new Blob([serializeKeymapFile(pruneOverrides(defs, overrides))], {
      type: 'application/json',
    })
    const url = URL.createObjectURL(blob)
    const a = document.createElement('a')
    a.href = url
    a.download = 'learning-hub-hotkeys.json'
    a.click()
    URL.revokeObjectURL(url)
  }

  const importFile = async (file: File) => {
    const parsed = parseKeymapFile(await file.text())
    if (!parsed) {
      setNotice(t('hotkeys.importFailed'))
      return
    }
    setOverrides(pruneOverrides(defs, parsed))
    setNotice(t('hotkeys.importDone'))
  }

  const copyMarkdown = async () => {
    const md = cheatSheetMarkdown(
      defs,
      keymap,
      (d) => t(d.titleKey),
      (k) => t(k),
      platform,
      t('hotkeys.sheetTitle'),
    )
    const ok = await writeClipboardText(md)
    setNotice(ok ? t('hotkeys.copied') : t('common.copy.failed'))
  }

  const customized = Object.keys(pruneOverrides(defs, overrides)).length

  return (
    <section id="hotkeys" className="scroll-mt-24 space-y-3" aria-labelledby="hotkeys-heading">
      <h2 id="hotkeys-heading" className="label">
        {t('hotkeys.title')}
      </h2>
      <p className="text-xs text-tertiary">{t('hotkeys.description')}</p>
      <label className="flex items-center gap-2 text-sm">
        <span>{t('hotkeys.preset.label')}</span>
        <select
          value={matchingPreset(defs, overrides) ?? 'custom'}
          onChange={(e) => {
            const preset = getPreset(e.target.value)
            if (preset) setOverrides(preset.build(defs))
          }}
          className="rounded-lg border border-neutral-200 bg-transparent px-2 py-1 [@media(pointer:coarse)]:min-h-11 dark:border-(--hub-border)"
        >
          {HOTKEY_PRESETS.map((p) => (
            <option key={p.id} value={p.id} title={t(p.descriptionKey)}>
              {t(p.nameKey)}
            </option>
          ))}
          {matchingPreset(defs, overrides) === null && (
            <option value="custom">{t('hotkeys.preset.custom')}</option>
          )}
        </select>
      </label>
      <input
        type="search"
        value={filter}
        onChange={(e) => setFilter(e.target.value)}
        placeholder={t('hotkeys.search')}
        aria-label={t('hotkeys.search')}
        className="w-full rounded-lg border border-neutral-200 bg-transparent px-3 py-2 text-sm [@media(pointer:coarse)]:min-h-11 dark:border-(--hub-border)"
      />
      {rows.length === 0 && <p className="text-sm text-tertiary">{t('hotkeys.noResults')}</p>}
      <ul className="divide-y divide-neutral-200 text-sm dark:divide-(--hub-border)">
        {rows.map((d) => {
          const title = t(d.titleKey)
          const key = keymap.get(d.id)
          const isRecording = recording === d.id
          const others = conflictIds.get(d.id)
          const isCustom = pruneOverrides(defs, overrides)[d.id] !== undefined
          const available = commandBus.isAvailable(d.id)
          const p = problem?.id === d.id ? problem.key : null
          // The record button's visible text, reused in its accessible name (WCAG 2.5.3).
          const visibleKeys = isRecording
            ? recorder.steps.length > 0
              ? recorder.steps.map((s) => formatHotkey(s, platform)).join(' ')
              : t('hotkeys.recording')
            : key
              ? formatHotkey(key, platform)
              : t('hotkeys.none')
          return (
            <li key={d.id} className="flex items-center justify-between gap-2 py-2">
              <div className="min-w-0">
                <p className={`truncate ${available ? '' : 'text-tertiary'}`}>{title}</p>
                <p className="text-xs text-tertiary">
                  {available
                    ? isCustom
                      ? t('hotkeys.customized')
                      : t('hotkeys.default')
                    : t('hotkeys.unavailable')}
                </p>
                {others && others.length > 0 && (
                  <p className="text-xs text-status-warning-text">
                    {t('hotkeys.conflict', {
                      commands: [...new Set(others)]
                        .map((id) => t(commandBus.get(id)?.titleKey ?? id))
                        .join(', '),
                    })}
                  </p>
                )}
                {isRecording && recorder.steps.length > 0 && (
                  <p className="text-xs text-tertiary" role="status">
                    {t('hotkeys.chordWait')}
                  </p>
                )}
                {p && (
                  <p className="text-xs text-status-warning-text" role="alert">
                    {t(`hotkeys.problem.${p}`)}
                  </p>
                )}
              </div>
              <div className="flex shrink-0 items-center gap-1">
                {/* visibleKeys mirrors the button text below exactly */}
                <Button
                  variant={isRecording ? 'primary' : 'secondary'}
                  className="px-2 py-1 font-mono text-xs"
                  // WCAG 2.5.3: the accessible name must start with the visible text (the key
                  // combo), so voice control can say what it sees; the command title follows.
                  aria-label={`${visibleKeys} ${title}: ${t('hotkeys.record')}`}
                  onClick={() => {
                    setProblem(null)
                    if (isRecording) stopRecording()
                    else {
                      setRecording(d.id)
                      setRecorder(EMPTY_RECORDER)
                    }
                  }}
                  onKeyDown={isRecording ? (e) => onRecordKey(d.id, e) : undefined}
                  onBlur={isRecording ? stopRecording : undefined}
                >
                  {visibleKeys}
                </Button>
                {isRecording && recorder.steps.length > 0 && (
                  <Button
                    variant="secondary"
                    className="px-2 py-1 text-xs"
                    // mouse down keeps focus on the record button so blur does not cancel first
                    onMouseDown={(e) => e.preventDefault()}
                    onClick={() => {
                      const hk = finishRecording(recorder)
                      if (hk) commit(d.id, hk)
                    }}
                  >
                    {t('hotkeys.finishChord')}
                  </Button>
                )}
                {isCustom && (
                  <Button
                    variant="ghost"
                    className="px-2 py-1 text-tertiary"
                    aria-label={`${title}: ${t('hotkeys.reset')}`}
                    onClick={() => reset(d.id)}
                  >
                    <RotateCcw className="size-3.5" aria-hidden />
                  </Button>
                )}
                {key && (
                  <Button
                    variant="ghost"
                    className="px-2 py-1 text-tertiary"
                    aria-label={`${title}: ${t('hotkeys.unbind')}`}
                    onClick={() =>
                      setOverrides(pruneOverrides(defs, { ...overrides, [d.id]: null }))
                    }
                  >
                    <X className="size-3.5" aria-hidden />
                  </Button>
                )}
              </div>
            </li>
          )
        })}
      </ul>
      <div className="flex flex-wrap items-center gap-2">
        <Button variant="secondary" disabled={customized === 0} onClick={() => setOverrides({})}>
          {t('hotkeys.resetAll')}
        </Button>
        <Button variant="secondary" onClick={exportFile}>
          {t('hotkeys.export')}
        </Button>
        <Button variant="secondary" onClick={() => void copyMarkdown()}>
          {t('hotkeys.copyMarkdown')}
        </Button>
        <Button variant="secondary" onClick={() => fileRef.current?.click()}>
          {t('hotkeys.import')}
        </Button>
        <input
          ref={fileRef}
          type="file"
          accept="application/json,.json"
          className="sr-only"
          tabIndex={-1}
          aria-label={t('hotkeys.import')}
          onChange={(e) => {
            const f = e.target.files?.[0]
            if (f) void importFile(f)
            e.target.value = ''
          }}
        />
        {notice && (
          <span role="status" className="text-xs text-tertiary">
            {notice}
          </span>
        )}
      </div>
    </section>
  )
}

export default HotkeysSection
