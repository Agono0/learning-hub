'use client'

/**
 * Settings → Capture (spec 17.07: CST-001 home, CST-002 destinations, and the CAP-010 diagnostics).
 *
 * The home lists each row with its value and one line of what it means. Destinations can be
 * pinned, renamed and dropped from memory; the share sheet reads the same preferences, so a pin
 * here changes the chips there. Diagnostics list the last twenty share attempts by kind, size and
 * code, never their content, and the report is text to copy that nothing uploads.
 *
 * Copy is English-only for now, like the other settings sections that have no strings yet, except
 * the storage row and the diagnostics sizes, which read the `capture.storage.*` lane catalog.
 *
 * The storage row (OFL-002, CAP-5) is `storageRow` below: one exported descriptor, so the shared
 * row model that rebuilds this panel (CAP-30) can lift it as it is.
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
import { resetPlan, row, type SettingRow } from '@learning-hub/core/capture/settings-home'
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
import { quotaShare, splitBytes } from '@learning-hub/core/platform-storage/quota'
import { clearOfflineCaches, localOutboxStore } from '@/lib/capture-outbox-store'
import { useStoredSetting, writeStoredSetting } from '@/lib/settings-store'
import { shareHandoffStore } from '@/lib/share-handoff-idb'
import { useAppFormatters } from '@/lib/format'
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
import { Button } from '@/ui/Button'
import { Panel } from '@/ui/Panel'
import { Toggle } from '@/ui/Toggle'
import './capture-lane-catalogs'

type Deck = { id: number; name: string }

type Translate = ReturnType<typeof useAppTranslator>['t']

/** A settings row with the state the storage row needs: warning styling and where to act. */
export interface PanelRow extends SettingRow {
  state: 'ok' | 'warning' | 'unknown'
  /** Where the offline cache controls are, shown on a warning. */
  actionHref: string | null
}

/**
 * The storage row: used of quota in the app's digit set, one consequence line, and from
 * `QUOTA_SHED_RATIO` of the quota a warning that says what to do. `size` writes a byte count in the
 * app's digits. Nothing here reads the browser, so a test can hand it any estimate.
 */
export function storageRow(
  estimate: { usage?: number; quota?: number } | null,
  t: Translate,
  size: (bytes: number) => string,
): PanelRow {
  const { share, warn, usageBytes, quotaBytes } = quotaShare(estimate)
  if (share === null || usageBytes === null || quotaBytes === null) {
    return {
      ...row('storage', '-', t('capture.storage.unknown')),
      state: 'unknown',
      actionHref: null,
    }
  }
  return {
    ...row(
      'storage',
      t('capture.storage.value', { used: size(usageBytes), total: size(quotaBytes) }),
      warn
        ? t('capture.storage.warnConsequence', { percent: Math.floor(share * 100) })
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
  const base = (key: string, value: string, consequence: string): PanelRow => ({
    ...row(key, value, consequence),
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
    setScanNote(
      writeStoredSetting(id, value)
        ? null
        : 'This device could not store that change, so it applies to this visit only.',
    )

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

  const save = (next: DestinationPrefs, message: string) => {
    setNote(
      writeDestinationPrefs(next)
        ? message
        : 'This device could not store that change, so it applies to this visit only.',
    )
  }
  const update = (id: string, patch: Partial<DestinationPrefs[string]>) => {
    const current = readDestinationPrefs()
    return { ...current, [id]: { ...current[id], ...patch } }
  }

  const pinned = remembered.filter((entry) => entry.pinned).length
  const rows: PanelRow[] = [
    {
      ...row(
        'destinations',
        `${remembered.length} remembered, ${pinned} pinned`,
        `Pinned destinations come first in the share sheet. Order is kept per ${scopeOf('order')}, pins per ${scopeOf('pinned')}.`,
      ),
      state: 'ok',
      actionHref: null,
    },
    storageRow(estimate, t, size),
    {
      ...row(
        'diagnostics',
        `${recentAttempts(attempts).length} recent attempts`,
        'The list shows kind, size and result, never what you captured.',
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
    <div className="mx-auto flex max-w-3xl flex-col gap-4 p-4">
      <Panel title="Capture settings">
        <ul className="flex flex-col gap-2">
          {rows.map((entry) => (
            <li
              key={entry.key}
              data-testid={`capture-row-${entry.key}`}
              data-state={entry.state}
              className={
                entry.state === 'warning' ? 'rounded border border-current p-2' : undefined
              }
            >
              <strong>{entry.key}</strong>: {entry.value}
              <p
                className={entry.state === 'warning' ? 'text-sm font-medium' : 'text-sm opacity-70'}
                role={entry.state === 'warning' ? 'alert' : undefined}
              >
                {entry.consequence}
              </p>
              {entry.key === 'storage' && entry.state === 'warning' && (
                <div className="mt-1 flex flex-wrap items-center gap-2">
                  <Button variant="secondary" onClick={() => void clearCache()}>
                    {t('capture.storage.clear')}
                  </Button>
                  {entry.actionHref !== null && (
                    <Link href={entry.actionHref} className="text-sm underline">
                      {t('capture.storage.openShare')}
                    </Link>
                  )}
                </div>
              )}
              {entry.key === 'storage' && clearNote !== null && (
                <p role="status" className="mt-1 text-sm">
                  {clearNote}
                </p>
              )}
            </li>
          ))}
        </ul>
        <p className="mt-2 text-sm opacity-70">
          A change applies to the next capture, not one in progress.
        </p>
        {note !== null && (
          <p role="status" className="mt-2 text-sm">
            {note}
          </p>
        )}
      </Panel>

      <Panel title={t('capture.scan.settings.title')}>
        <div data-testid="capture-scan-section" className="flex flex-col gap-3">
          <ul className="flex flex-col gap-2">
            {scanRows(scan, t, size).map((entry) => (
              <li
                key={entry.key}
                data-testid={`capture-row-${entry.key}`}
                data-state={entry.state}
                className={
                  entry.state === 'warning' ? 'rounded border border-current p-2' : undefined
                }
              >
                <strong>{entry.key}</strong>: {entry.value}
                <p className="text-sm opacity-70">{entry.consequence}</p>
              </li>
            ))}
          </ul>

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
                  className="rounded border px-2 py-1"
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

      <CaptureMailPanel
        onHeldNotice={(payload) => void showCaptureNotification(heldMailNotification(payload))}
      />

      <Panel title="Destinations">
        {loadFailed && <p role="alert">Could not load your decks.</p>}
        {!loadFailed && remembered.length === 0 && <p>No destinations yet.</p>}
        <ul className="flex flex-col gap-2">
          {remembered.map((entry) => (
            <li key={entry.id} className="flex flex-wrap items-center gap-2">
              <input
                aria-label={`Label for ${entry.pageTitle}`}
                defaultValue={entry.label}
                className="rounded border px-2 py-1"
                onBlur={(event) => {
                  const next = renameLabel(entry, event.target.value).label
                  if (next !== entry.label && next !== '')
                    save(update(entry.id, { label: next }), 'Renamed. The deck title is unchanged.')
                }}
              />
              <Button
                variant="ghost"
                aria-pressed={entry.pinned}
                onClick={() =>
                  save(
                    update(entry.id, { pinned: !entry.pinned }),
                    entry.pinned ? 'Unpinned.' : 'Pinned.',
                  )
                }
              >
                {entry.pinned ? 'Unpin' : 'Pin'}
              </Button>
              {confirming === entry.id ? (
                <>
                  <span className="text-sm">
                    {removeMemory(entry).deletesItems === false &&
                      'This forgets the destination. Nothing is deleted.'}
                  </span>
                  <Button
                    onClick={() => {
                      setConfirming(null)
                      save(
                        update(entry.id, { forgotten: true }),
                        'Forgotten. You can still find it by search.',
                      )
                    }}
                  >
                    Forget
                  </Button>
                  <Button variant="ghost" onClick={() => setConfirming(null)}>
                    Cancel
                  </Button>
                </>
              ) : (
                <Button variant="ghost" onClick={() => setConfirming(entry.id)}>
                  Forget
                </Button>
              )}
            </li>
          ))}
        </ul>

        <label className="mt-4 block text-sm">
          Find a destination
          <input
            aria-label="Find a destination"
            value={query}
            onChange={(event) => setQuery(event.target.value)}
            className="ms-2 rounded border px-2 py-1"
          />
        </label>
        <ul className="mt-2">
          {found.map((entry) => (
            <li key={entry.id} className="flex items-center gap-2">
              {entry.label}
              {!entry.remembered && (
                <Button
                  variant="ghost"
                  onClick={() => save(update(entry.id, { forgotten: false }), 'Remembered again.')}
                >
                  Remember again
                </Button>
              )}
            </li>
          ))}
        </ul>
        {forgotten.length > 0 && (
          <p className="mt-2 text-sm opacity-70">
            {forgotten.length} forgotten, still reachable by search.
          </p>
        )}

        {plan.changes.length > 0 && (
          <div className="mt-4">
            {!resetting ? (
              <Button variant="ghost" onClick={() => setResetting(true)}>
                Reset destinations
              </Button>
            ) : (
              <div role="group" aria-label="Reset destinations">
                <p className="text-sm">
                  This changes {plan.changes.length} values in this section only:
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
                    save({}, 'Destinations are back to their defaults.')
                  }}
                >
                  Reset
                </Button>
                <Button variant="ghost" onClick={() => setResetting(false)}>
                  Cancel
                </Button>
              </div>
            )}
          </div>
        )}
      </Panel>

      <Panel title="Diagnostics">
        {attempts.length === 0 ? (
          <p>No attempts waiting or failed on this device.</p>
        ) : (
          <ul className="text-sm">
            {recentAttempts(attempts).map((attempt) => {
              const line = diagnosticRow(attempt)
              return (
                <li key={attempt.id}>
                  {line.kind}, {line.byteSize} bytes, {line.code ?? 'waiting'}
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
          Copy report
        </Button>
        {copied && <span role="status"> Copied. Nothing was uploaded.</span>}
      </Panel>
    </div>
  )
}
