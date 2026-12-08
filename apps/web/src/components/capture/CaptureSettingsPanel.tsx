'use client'

/**
 * Settings → Capture (spec 17.07: CST-001 home, CST-002 destinations, CST-004 defaults per surface,
 * CST-010 the settings file, VOX-003 audio retention, and the CAP-010 diagnostics).
 *
 * The home lists each row with its label from the catalog, its value and one line of what it means.
 * It used to render the row's own key as the label and every string on the page as an English
 * literal (CAP-30): a section that prints `destinations: 3 remembered, 1 pinned` is not a settings
 * section, and it is not Arabic either. Destinations can be pinned, renamed and dropped from memory;
 * the share sheet reads the same preferences, so a pin here changes the chips there. Diagnostics
 * list the last twenty share attempts by kind, size and code, never their content, and the report is
 * text to copy that nothing uploads.
 *
 * The sections under the rows are where each one is changed: defaults per surface (CAP-31), voice
 * and audio (CAP-32) and the settings file (CAP-33). The storage row (OFL-002, CAP-5) is
 * `storageRow` below and the scanning rows (CAP-17) are `scanRows`: one exported descriptor each, so
 * the row model and the tests can lift them as they are.
 */
import { useCallback, useEffect, useMemo, useState } from 'react'
import Link from 'next/link'
import {
  diagnosticRow,
  recentAttempts,
  reportText,
  storageLines,
  type Attempt,
} from '@learning-hub/core/capture/diagnostics'
import {
  pickerOrder,
  removeMemory,
  renameLabel,
  scopeOf,
  searchable,
} from '@learning-hub/core/capture/destination-settings'
import { notificationsOff } from '@learning-hub/core/capture/capture-notifications'
import { CAPTURE_SURFACES } from '@learning-hub/core/capture/surface-defaults'
import { applyWhen, resetPlan, row, withPermission } from '@learning-hub/core/capture/settings-home'
import {
  LANGUAGE_PACKS,
  SCAN_LANGUAGES,
  SCAN_SETTING_IDS,
  addLanguage,
  missingPack,
  moveLanguage,
  removeLanguage,
  resolveScanDefaults,
  type LanguageChoice,
  type ScanDefaults,
  type ScanLanguage,
} from '@learning-hub/core/capture/scan-defaults'
import { quotaShare, splitBytes, type ByteUnit } from '@learning-hub/core/platform-storage/quota'
import { clearOfflineCaches, localOutboxStore } from '@/lib/capture-outbox-store'
import { useStoredSetting, writeStoredSetting } from '@/lib/settings-store'
import { shareHandoffStore } from '@/lib/share-handoff-idb'
import { formatAppPercent, useAppFormatters } from '@/lib/format'
import { useAppTranslator } from '@/lib/use-app-translator'
import {
  destinationEntries,
  readDestinationPrefs,
  useDestinationPrefs,
  writeDestinationPrefs,
  type DestinationPrefs,
} from '@/lib/capture-destination-store'
import { apiGet } from '@/lib/transport'
import { CaptureMailPanel } from './CaptureMailPanel'
import { heldMailNotification, showCaptureNotification } from '@/lib/share-attachment'
import { AudioSection } from './settings/AudioSection'
import { DefaultsSection } from './settings/DefaultsSection'
import { SettingsRowList, type PanelRow } from './settings/RowList'
import { TransferSection } from './settings/TransferSection'
import { audioUsageNow } from './settings/audio-ledger'
import { useCaptureSettings } from './settings/store'
import { Button } from '@/ui/Button'
import { Panel } from '@/ui/Panel'
import { Toggle } from '@/ui/Toggle'
import './capture-lane-catalogs'

export type { PanelRow }

type Deck = { id: number; name: string }

type Translate = ReturnType<typeof useAppTranslator>['t']

/** The unit word for a byte scale, from the catalog, so the sentence around it decides the order. */
function unitWord(t: Translate, unit: ByteUnit): string {
  switch (unit) {
    case 'B':
      return t('capture.storage.unit.b')
    case 'KB':
      return t('capture.storage.unit.kb')
    case 'MB':
      return t('capture.storage.unit.mb')
    case 'GB':
      return t('capture.storage.unit.gb')
    case 'TB':
      return t('capture.storage.unit.tb')
  }
}

/**
 * The storage row: used of quota in the app's digit set, one consequence line, and from
 * `QUOTA_SHED_RATIO` of the quota a warning that says what to do. The byte count goes to the
 * message as a number and the message carries the unit word, so the unit is translated with the
 * sentence instead of being glued on by the call site. Nothing here reads the browser, so a test
 * can hand it any estimate.
 */
export function storageRow(
  estimate: { usage?: number; quota?: number } | null,
  t: Translate,
  /** The percent formatter comes in as a parameter: a percentage is the formatter's job (#6951). */
  percent: (fraction: number) => string,
): PanelRow {
  const { share, warn, usageBytes, quotaBytes } = quotaShare(estimate)
  if (share === null || usageBytes === null || quotaBytes === null) {
    return {
      ...row('storage', '-', t('capture.storage.unknown')),
      state: 'unknown',
      actionHref: null,
    }
  }
  const used = splitBytes(usageBytes)
  const total = splitBytes(quotaBytes)
  return {
    ...row(
      'storage',
      t('capture.storage.value', {
        used: used.value,
        usedUnit: unitWord(t, used.unit),
        total: total.value,
        totalUnit: unitWord(t, total.unit),
      }),
      warn
        ? t('capture.storage.warnConsequence', { percent: percent(share) })
        : t('capture.storage.consequence'),
    ),
    state: warn ? 'warning' : 'ok',
    actionHref: warn ? '/capture/share' : null,
  }
}

/**
 * The Scanning rows (CAP-17): language order, handwriting, keep image and one row for each language
 * whose pack is not installed, with the pack's own size. One exported descriptor per row set, so
 * the shared row model can lift it as it is. `packs` is the pack metadata; a test can hand it a
 * missing one.
 */
export function scanRows(
  defaults: ScanDefaults,
  t: Translate,
  size: (bytes: number) => string,
  packs: Record<ScanLanguage, LanguageChoice> = LANGUAGE_PACKS,
): PanelRow[] {
  const name = (code: string) => t(`capture.camera.lang.${code}`)
  // The pack row names the language it installs, not the row: a catalog display name wins, and a
  // language the catalog has no name for falls back to the pack's own endonym, so a reader looking
  // for their own language sees it written the way they write it rather than as a bare code.
  const languageName = (code: string): string => {
    const key = `capture.camera.lang.${code}`
    const text = t(key)
    if (text !== key) return text
    return packs[code as ScanLanguage]?.endonym ?? code
  }
  const base = (
    key: string,
    value: string,
    consequence: string,
    labelText?: string,
  ): PanelRow => ({
    ...row(key, value, consequence, undefined, labelText),
    state: 'ok',
    actionHref: null,
  })
  const rows: PanelRow[] = [
    base(
      'scan-language',
      defaults.order.length === 0
        ? t('capture.scan.settings.orderNone')
        : t('capture.scan.settings.orderValue', { order: defaults.order.map(name).join(', ') }),
      t('capture.scan.settings.orderHint'),
    ),
    base(
      'scan-handwriting',
      t(
        defaults.handwriting
          ? 'capture.scan.settings.handwritingOn'
          : 'capture.scan.settings.handwritingOff',
      ),
      t('capture.settings.handwritingLowerQuality'),
    ),
    base(
      'scan-keep-image',
      t(
        defaults.keepImage
          ? 'capture.scan.settings.keepValueOn'
          : 'capture.scan.settings.keepValueOff',
      ),
      defaults.keepLocked
        ? t('capture.scan.settings.keepLocked')
        : t('capture.scan.settings.newScansOnly'),
    ),
  ]
  for (const code of defaults.order) {
    const pack = missingPack(packs[code])
    if (pack.offersInstall && pack.template !== null)
      rows.push({
        ...base(
          `scan-pack-${code}`,
          t('capture.scan.settings.packValue', { language: name(code), size: size(pack.bytes) }),
          t(pack.template),
          languageName(code),
        ),
        state: 'warning',
      })
  }
  return rows
}

/** The share outbox as attempts: kind, size and a code, with no content (CAP-010 rule 1). */
export function outboxAttempts(
  items: { clientId: string; path: string; body: unknown; state: string; tries: number }[],
): Attempt[] {
  return items.map((item) => ({
    id: item.clientId,
    kind: item.path,
    byteSize: JSON.stringify(item.body ?? '').length,
    timings: [],
    code: item.state === 'failed' ? `failed after ${item.tries}` : null,
  }))
}

/** Today in the reader's own zone, which is what names the exported file. */
function localDateString(now: Date): string {
  const month = String(now.getMonth() + 1).padStart(2, '0')
  const day = String(now.getDate()).padStart(2, '0')
  return `${now.getFullYear()}-${month}-${day}`
}

/**
 * Whether the browser has granted a permission this section depends on, so a row can say
 * "unavailable: needs the microphone" instead of doing nothing when it is pressed (rule 2).
 */
function useGranted(name: 'microphone' | 'camera'): boolean {
  const [granted, setGranted] = useState(false)
  useEffect(() => {
    let live = true
    const permissions = typeof navigator === 'undefined' ? undefined : navigator.permissions
    if (permissions === undefined || typeof permissions.query !== 'function') return
    permissions
      .query({ name: name as PermissionName })
      .then((status) => {
        if (live) setGranted(status.state === 'granted')
      })
      .catch(() => undefined)
    return () => {
      live = false
    }
  }, [name])
  return granted
}

export function CaptureSettingsPanel() {
  const prefs = useDestinationPrefs()
  const [decks, setDecks] = useState<Deck[]>([])
  const [loadFailed, setLoadFailed] = useState(false)
  const [query, setQuery] = useState('')
  const [attempts, setAttempts] = useState<Attempt[]>([])
  const [confirming, setConfirming] = useState<string | null>(null)
  const [resetting, setResetting] = useState(false)
  const [note, setNote] = useState<string | null>(null)
  const [copied, setCopied] = useState(false)
  const { t } = useAppTranslator()
  const fmt = useAppFormatters()
  const { settings, save } = useCaptureSettings()
  const microphone = useGranted('microphone')
  const [estimate, setEstimate] = useState<{ usage?: number; quota?: number } | null>(null)
  const [handoffBytes, setHandoffBytes] = useState<number | null>(null)
  const [clearNote, setClearNote] = useState<string | null>(null)
  const storedLanguages = useStoredSetting<string[]>(SCAN_SETTING_IDS.languages)
  const storedHandwriting = useStoredSetting<boolean>(SCAN_SETTING_IDS.handwriting)
  const storedKeepImage = useStoredSetting<boolean>(SCAN_SETTING_IDS.keepImage)
  const scan = resolveScanDefaults({
    languages: storedLanguages,
    handwriting: storedHandwriting,
    keepImage: storedKeepImage,
  })
  const [addChoice, setAddChoice] = useState<ScanLanguage | ''>('')
  const [scanNote, setScanNote] = useState<string | null>(null)
  const writeScan = (id: string, value: boolean | string[]) =>
    setScanNote(writeStoredSetting(id, value) ? null : t('capture.settings.storeFailed'))

  const readEstimate = useCallback(async () => {
    try {
      return (await navigator.storage?.estimate?.()) ?? null
    } catch {
      return null
    }
  }, [])

  const size = (bytes: number) => {
    const { value, unit } = splitBytes(bytes)
    return `${fmt.number(value, { maximumFractionDigits: 1 })} ${unit}`
  }

  const clearCache = async () => {
    const before = estimate?.usage ?? 0
    // The worker answers with the bytes it actually dropped; the estimate is the fallback for a browser
    // that has not caught up yet (CAP-1).
    const cleared = await clearOfflineCaches()
    const after = await readEstimate()
    setEstimate(after)
    const freed =
      typeof cleared === 'number' ? cleared : Math.max(0, before - (after?.usage ?? before))
    setClearNote(
      cleared === null
        ? t('capture.storage.clearUnavailable')
        : freed > 0
          ? t('capture.storage.freed', { size: size(freed) })
          : t('capture.storage.clearedNoChange'),
    )
  }

  useEffect(() => {
    let live = true
    void readEstimate().then((reading) => live && setEstimate(reading))
    void shareHandoffStore
      .sizeBytes()
      .then((bytes) => live && setHandoffBytes(bytes))
      .catch(() => undefined)
    return () => {
      live = false
    }
  }, [readEstimate])

  useEffect(() => {
    let live = true
    apiGet<{ decks: Deck[] }>('/api/decks')
      .then((reply) => live && setDecks(reply.decks ?? []))
      .catch(() => live && setLoadFailed(true))
    void localOutboxStore.list().then((items) => live && setAttempts(outboxAttempts(items)))
    return () => {
      live = false
    }
  }, [])

  const entries = useMemo(() => destinationEntries(decks, prefs), [decks, prefs])
  const remembered = pickerOrder(entries.filter((entry) => entry.remembered))
  const forgotten = entries.filter((entry) => !entry.remembered)
  const found = query.trim() === '' ? [] : searchable(entries, query)

  const saveNote = (next: DestinationPrefs, message: string) => {
    setNote(writeDestinationPrefs(next) ? message : t('capture.settings.storeFailed'))
  }
  const update = (id: string, patch: Partial<DestinationPrefs[string]>) => {
    const current = readDestinationPrefs()
    return { ...current, [id]: { ...current[id], ...patch } }
  }

  const pinned = remembered.filter((entry) => entry.pinned).length
  const audio = audioUsageNow()
  const audioHeld = audio.perItem.length
  const sending = attempts.find((attempt) => attempt.code === null)
  const timing = applyWhen(Date.now(), sending === undefined ? 0 : Date.now() - 1)

  const rows: PanelRow[] = [
    {
      ...row(
        'destinations',
        t('capture.settings.value.destinations', { remembered: remembered.length, pinned }),
        t('capture.settings.consequence.destinations'),
      ),
      state: 'ok',
      actionHref: null,
    },
    storageRow(estimate, t, formatAppPercent),
    {
      ...row(
        'notifications',
        t(settings.notifications ? 'capture.settings.value.on' : 'capture.settings.value.off'),
        t(
          settings.notifications
            ? 'capture.settings.consequence.notificationsOn'
            : 'capture.settings.consequence.notificationsOff',
        ),
      ),
      state: notificationsOff().notifications === false ? 'ok' : 'warning',
      actionHref: null,
    },
    {
      ...row(
        'extension',
        t('capture.settings.value.extension'),
        t('capture.settings.consequence.extension'),
      ),
      state: 'ok',
      actionHref: null,
    },
    {
      ...withPermission(
        row(
          'audio',
          audioHeld === 0
            ? t('capture.settings.value.audioNone')
            : t('capture.settings.value.audio', { size: size(audio.totalBytes), count: audioHeld }),
          t('capture.settings.consequence.audio'),
        ),
        'microphone',
        microphone,
      ),
      state: 'ok',
      actionHref: null,
    },
    {
      ...row(
        'transfer',
        t('capture.settings.value.transfer'),
        t('capture.settings.consequence.transfer'),
      ),
      state: 'ok',
      actionHref: null,
    },
    {
      ...row(
        'defaults',
        t('capture.settings.value.defaults', { count: CAPTURE_SURFACES.length }),
        t('capture.settings.consequence.defaults'),
      ),
      state: 'ok',
      actionHref: null,
    },
    {
      ...row(
        'diagnostics',
        t('capture.settings.value.diagnostics', { count: recentAttempts(attempts).length }),
        t('capture.settings.consequence.diagnostics'),
      ),
      state: 'ok',
      actionHref: null,
    },
  ]

  const labelChanges = Object.fromEntries(
    entries.flatMap((entry) => [
      [`pinned:${entry.id}`, String(entry.pinned)],
      [`label:${entry.id}`, entry.label],
      [`remembered:${entry.id}`, String(entry.remembered)],
    ]),
  )
  const defaults = Object.fromEntries(
    entries.flatMap((entry) => [
      [`pinned:${entry.id}`, 'false'],
      [`label:${entry.id}`, entry.pageTitle],
      [`remembered:${entry.id}`, 'true'],
    ]),
  )
  const plan = resetPlan(labelChanges, defaults)
  const report = reportText(attempts)
  const sizes = storageLines(attempts, handoffBytes)

  return (
    <div className="flex w-full flex-col gap-4">
      <Panel title={t('capture.settings.title')}>
        <SettingsRowList rows={rows} t={t}>
          {(entry) =>
            entry.key === 'notifications' ? (
              <div className="mt-1">
                <Button
                  variant="secondary"
                  aria-pressed={settings.notifications}
                  onClick={() => {
                    if (!save({ notifications: !settings.notifications })) {
                      setNote(t('capture.settings.storeFailed'))
                    }
                  }}
                >
                  {t(
                    settings.notifications
                      ? 'capture.settings.notifications.turnOff'
                      : 'capture.settings.notifications.turnOn',
                  )}
                </Button>
              </div>
            ) : entry.key === 'storage' && (entry.state === 'warning' || clearNote !== null) ? (
              <div className="mt-1 flex flex-wrap items-center gap-2">
                {entry.state === 'warning' && (
                  <Button variant="secondary" onClick={() => void clearCache()}>
                    {t('capture.storage.clear')}
                  </Button>
                )}
                {entry.state === 'warning' && entry.actionHref !== null && (
                  <Link href={entry.actionHref} className="text-sm underline">
                    {t('capture.storage.openShare')}
                  </Link>
                )}
                {clearNote !== null && (
                  <p role="status" className="w-full text-sm">
                    {clearNote}
                  </p>
                )}
              </div>
            ) : null
          }
        </SettingsRowList>
        {timing === 'next-capture' && (
          <p className="mt-2 text-sm opacity-70">{t('capture.settings.nextCapture')}</p>
        )}
        {note !== null && (
          <p role="status" className="mt-2 text-sm">
            {note}
          </p>
        )}
      </Panel>

      <Panel title={t('capture.scan.settings.title')}>
        <div data-testid="capture-scan-section" className="flex flex-col gap-3">
          <SettingsRowList rows={scanRows(scan, t, size)} t={t} />

          <div role="group" aria-label={t('capture.scan.settings.order')}>
            <p className="text-sm font-medium">{t('capture.scan.settings.order')}</p>
            {scan.order.length === 0 ? (
              <p className="text-sm opacity-70">{t('capture.scan.settings.empty')}</p>
            ) : (
              <ol data-testid="scan-language-order" className="flex flex-col gap-1">
                {scan.order.map((code, index) => {
                  const language = t(`capture.camera.lang.${code}`)
                  return (
                    <li key={code} className="flex flex-wrap items-center gap-2">
                      <span>{language}</span>
                      <Button
                        variant="ghost"
                        disabled={index === 0}
                        aria-label={t('capture.scan.settings.earlier', { language })}
                        onClick={() =>
                          writeScan(SCAN_SETTING_IDS.languages, moveLanguage(scan.order, code, -1))
                        }
                      >
                        {t('capture.camera.moveUp')}
                      </Button>
                      <Button
                        variant="ghost"
                        disabled={index === scan.order.length - 1}
                        aria-label={t('capture.scan.settings.later', { language })}
                        onClick={() =>
                          writeScan(SCAN_SETTING_IDS.languages, moveLanguage(scan.order, code, 1))
                        }
                      >
                        {t('capture.camera.moveDown')}
                      </Button>
                      <Button
                        variant="ghost"
                        aria-label={t('capture.scan.settings.remove', { language })}
                        onClick={() =>
                          writeScan(SCAN_SETTING_IDS.languages, removeLanguage(scan.order, code))
                        }
                      >
                        {t('capture.camera.remove')}
                      </Button>
                    </li>
                  )
                })}
              </ol>
            )}
            {scan.order.length < SCAN_LANGUAGES.length && (
              <div className="mt-2 flex flex-wrap items-center gap-2">
                <select
                  aria-label={t('capture.scan.settings.add')}
                  value={addChoice}
                  onChange={(event) => setAddChoice(event.target.value as ScanLanguage | '')}
                  className="max-w-full rounded border px-2 py-1 [@media(pointer:coarse)]:min-h-11"
                >
                  <option value="">{t('capture.scan.settings.add')}</option>
                  {SCAN_LANGUAGES.filter((code) => !scan.order.includes(code)).map((code) => (
                    <option key={code} value={code}>
                      {t(`capture.camera.lang.${code}`)}
                    </option>
                  ))}
                </select>
                <Button
                  variant="secondary"
                  disabled={addChoice === ''}
                  onClick={() => {
                    if (addChoice === '') return
                    writeScan(SCAN_SETTING_IDS.languages, addLanguage(scan.order, addChoice))
                    setAddChoice('')
                  }}
                >
                  {t('capture.scan.settings.addAction')}
                </Button>
              </div>
            )}
          </div>

          <Toggle
            checked={scan.handwriting}
            onChange={(next) => writeScan(SCAN_SETTING_IDS.handwriting, next)}
            label={t('capture.scan.settings.handwriting')}
            description={t('capture.settings.handwritingLowerQuality')}
          />
          <Toggle
            checked={scan.keepImage}
            disabled={scan.keepLocked}
            onChange={(next) => writeScan(SCAN_SETTING_IDS.keepImage, next)}
            label={t('capture.scan.settings.keepImage')}
            description={scan.keepLocked ? t('capture.scan.settings.keepLocked') : undefined}
          />
          <p className="text-sm opacity-70">{t('capture.scan.settings.newScansOnly')}</p>
          {scanNote !== null && (
            <p role="status" className="text-sm">
              {scanNote}
            </p>
          )}
        </div>
      </Panel>

      <DefaultsSection
        t={t}
        permissions={{
          screen:
            typeof navigator !== 'undefined' &&
            typeof navigator.mediaDevices?.getDisplayMedia === 'function',
          page: true,
        }}
      />

      <AudioSection t={t} size={size} />

      <TransferSection t={t} localDate={localDateString(new Date())} />

      <CaptureMailPanel
        onHeldNotice={(payload) => void showCaptureNotification(heldMailNotification(payload))}
      />

      <Panel title={t('capture.settings.row.destinations.label')}>
        {loadFailed && <p role="alert">{t('capture.settings.loadFailed')}</p>}
        {!loadFailed && remembered.length === 0 && <p>{t('capture.settings.noDestinations')}</p>}
        <ul className="flex flex-col gap-2">
          {remembered.map((entry) => (
            <li key={entry.id} className="flex flex-wrap items-center gap-2">
              <input
                aria-label={t('capture.settings.labelFor', { title: entry.pageTitle })}
                defaultValue={entry.label}
                className="max-w-full rounded border px-2 py-1 [@media(pointer:coarse)]:min-h-11"
                onBlur={(event) => {
                  const next = renameLabel(entry, event.target.value).label
                  if (next !== entry.label && next !== '')
                    saveNote(update(entry.id, { label: next }), t('capture.settings.renamed'))
                }}
              />
              <Button
                variant="ghost"
                aria-pressed={entry.pinned}
                onClick={() =>
                  saveNote(
                    update(entry.id, { pinned: !entry.pinned }),
                    entry.pinned ? t('capture.settings.unpinned') : t('capture.settings.pinned'),
                  )
                }
              >
                {entry.pinned ? t('capture.settings.unpin') : t('capture.settings.pin')}
              </Button>
              {confirming === entry.id ? (
                <>
                  <span className="text-sm">
                    {removeMemory(entry).deletesItems === false && t('capture.settings.forgetNote')}
                  </span>
                  <Button
                    onClick={() => {
                      setConfirming(null)
                      saveNote(
                        update(entry.id, { forgotten: true }),
                        t('capture.settings.forgotten'),
                      )
                    }}
                  >
                    {t('capture.settings.forget')}
                  </Button>
                  <Button variant="ghost" onClick={() => setConfirming(null)}>
                    {t('capture.settings.cancel')}
                  </Button>
                </>
              ) : (
                <Button variant="ghost" onClick={() => setConfirming(entry.id)}>
                  {t('capture.settings.forget')}
                </Button>
              )}
            </li>
          ))}
        </ul>

        <label className="mt-4 block text-sm">
          {t('capture.settings.findDestination')}
          <input
            aria-label={t('capture.settings.findDestination')}
            value={query}
            onChange={(event) => setQuery(event.target.value)}
            className="ms-2 max-w-full rounded border px-2 py-1 [@media(pointer:coarse)]:min-h-11"
          />
        </label>
        <ul className="mt-2">
          {found.map((entry) => (
            <li key={entry.id} className="flex items-center gap-2">
              {entry.label}
              {!entry.remembered && (
                <Button
                  variant="ghost"
                  onClick={() =>
                    saveNote(
                      update(entry.id, { forgotten: false }),
                      t('capture.settings.remembered'),
                    )
                  }
                >
                  {t('capture.settings.rememberAgain')}
                </Button>
              )}
            </li>
          ))}
        </ul>
        {forgotten.length > 0 && (
          <p className="mt-2 text-sm opacity-70">
            {t('capture.settings.forgottenCount', { count: forgotten.length })}
          </p>
        )}

        {plan.changes.length > 0 && (
          <div className="mt-4">
            {!resetting ? (
              <Button variant="ghost" onClick={() => setResetting(true)}>
                {t('capture.settings.resetDestinations')}
              </Button>
            ) : (
              <div role="group" aria-label={t('capture.settings.resetDestinations')}>
                <p className="text-sm">
                  {t('capture.settings.resetConfirm', { count: plan.changes.length })}
                </p>
                <ul className="text-sm">
                  {plan.changes.map((change) => (
                    <li key={change.key}>
                      {change.key}: {change.from} to {change.to}
                    </li>
                  ))}
                </ul>
                <Button
                  onClick={() => {
                    setResetting(false)
                    saveNote({}, t('capture.settings.remembered'))
                  }}
                >
                  {t('capture.settings.reset')}
                </Button>
                <Button variant="ghost" onClick={() => setResetting(false)}>
                  {t('capture.settings.cancel')}
                </Button>
              </div>
            )}
          </div>
        )}
      </Panel>

      <Panel title={t('capture.settings.row.diagnostics.label')}>
        {attempts.length === 0 ? (
          <p>{t('capture.settings.noAttempts')}</p>
        ) : (
          <ul className="text-sm">
            {recentAttempts(attempts).map((attempt) => {
              const line = diagnosticRow(attempt)
              return (
                <li key={attempt.id}>
                  {t('capture.settings.attemptLine', {
                    kind: line.kind,
                    size: line.byteSize,
                    result: line.code ?? t('capture.settings.waiting'),
                  })}
                </li>
              )
            })}
          </ul>
        )}
        <ul className="mt-2 text-sm" data-testid="capture-diagnostics-sizes">
          <li>{t('capture.diagnostics.outboxSize', { size: size(sizes.outboxBytes) })}</li>
          {sizes.handoffBytes !== null && (
            <li>{t('capture.diagnostics.handoffSize', { size: size(sizes.handoffBytes) })}</li>
          )}
        </ul>
        <Button
          variant="ghost"
          onClick={() => {
            void navigator.clipboard?.writeText(report.text).then(() => setCopied(true))
          }}
        >
          {t('capture.settings.copyReport')}
        </Button>
        {copied && <span role="status"> {t('capture.settings.copied')}</span>}
      </Panel>
    </div>
  )
}
