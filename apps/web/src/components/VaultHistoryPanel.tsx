'use client'

/**
 * The history panel of one vault item (spec 27.39 ENC-380 to ENC-389, spec 27.110 ENC-1076 to
 * ENC-1083). The caller owns the item, its key and its versions; this panel draws the list, asks
 * before a restore, and draws a comparison it is handed. Every word comes from the catalog, the
 * numbers go through the caller's formatter, and nothing here decrypts, saves or fetches.
 *
 * 1. The header states how many versions the item has and how many are kept (ENC-384 rule 7,
 *    ENC-1079 rule 7), so history is known before the panel is opened.
 * 2. A row shows the version number, the author, the save time and a size band. It never shows a
 *    value, a preview or an exact length (ENC-384 rule 1).
 * 3. Restore asks first and shows the difference count; a read-only person is told why restore is
 *    not theirs to do, in the sentence that names the missing permission (ENC-383 rules 1 to 5).
 * 4. The limits of keeping history sit at the foot of the list, one sentence each (ENC-389).
 * 5. A comparison over a megabyte asks before drawing; a side that will not open shows as
 *    unavailable and nothing is compared (ENC-385 rules 4 and 6).
 * 6. A changed secret field shows that it changed; its values appear only after a tap and hide
 *    again on their own (ENC-1077 rules 1 to 4).
 * 7. Copying a comparison needs a confirm that names the fields holding secrets (ENC-1082).
 * 8. A refusal says which limit refused it and what the limit is. Pinning past the pin limit
 *    (ENC-381 rule 5) shows `vaultitems.history.pinLimit` with the number the refusal used, and a
 *    count that had to be clamped to the range shows `vaultitems.history.limitRange` with the two
 *    edges. Both sentences already live in the catalog; the panel's job is to stop dropping them.
 *    Neither control is disabled without a reason: a person who cannot pin is told, at the control
 *    they pressed, why and what the number is.
 * 9. The pin control says what pressing it does (`vaultitems.history.pinAction`), and the sentence
 *    that explains a pin (`vaultitems.history.pinned`) is only ever a badge on a row that is pinned.
 *    The control used to wear that sentence, which made an unpinned row read as a pinned one and,
 *    once the row was too wide for the column, left the sentence on a line of its own under the
 *    list where it looked like a summary of nothing.
 */
import React, { useEffect, useState } from 'react'
import {
  REVEAL_SECONDS,
  authorLabel,
  comparisonCopyConfirm,
  comparisonLimits,
  comparisonWarning,
  diffAvailability,
  diffGuard,
  historyLimits,
  normalizeVersionLimit,
  pinVersion,
  restoreVersion,
  revealWindow,
  versionCountHeader,
  versionListPage,
  type Comparison,
  type VersionRecord,
  SIZE_BAND_KB,
} from '@learning-hub/core/private-vault/versions'
import { Badge, Button, Callout } from '@/ui'
import { useAppTranslator } from '@/lib/use-app-translator'
import '@/ui/lane-catalogs/subsets/src-components--vault-items'

export interface VaultHistoryPanelProps {
  itemId: string
  versions: readonly VersionRecord[]
  /**
   * The count this workspace asks an item to keep (ENC-1079 rule 7). It is the number as it was
   * asked for, not the number in force: the panel applies it, and when the number is outside the
   * range the rules allow it shows the count in force and the sentence that says why.
   */
  limit: number | string | null
  /**
   * A range the store refused, when the store is the one that clamped the count.
   *
   * A server that stores the count clamps it there, so the number that arrives is already the edge of
   * the range and the panel's own clamp has nothing to explain. This is the sentence it would have
   * written, handed over rather than re-derived: same key, same two edges, one rendering path.
   */
  limitRefusal?: { min: number; max: number } | null
  /**
   * A pin the store refused, when the store is the one that counted the pins.
   *
   * The panel asks before the caller is told, which covers this screen; a second device can still pin
   * first, and the refusal that comes back has to land at the control the person pressed rather than
   * leaving a button that looked like it worked.
   */
  pinRefusal?: { refusal: 'pin-limit' | 'missing'; max: number } | null
  canWrite: boolean
  locale?: string
  page?: number
  /** Formats a save time in the reader's locale; the caller owns the calendar rules. */
  formatSavedAt: (savedAt: number) => string
  /** Formats a byte total for the size guard; the caller owns the number rules. */
  formatSize: (bytes: number) => string
  onRestore?: (version: number) => void
  onPin?: (version: number) => void
  /**
   * Writes the count in force back, so the range sentence stops applying. Without it the sentence is
   * only a report, and a device that once asked for a number outside the range carries it for ever.
   */
  onAcceptLimit?: (limit: number) => void
  comparison?: Comparison | null
  comparisonBytes?: { previousBytes: number; nextBytes: number }
  previousOpens?: boolean
  nextOpens?: boolean
  onCopyComparison?: (secretFields: readonly string[]) => void
}

const BAND_KEY = {
  tiny: 'vaultitems.history.band.tiny',
  small: 'vaultitems.history.band.small',
  medium: 'vaultitems.history.band.medium',
  large: 'vaultitems.history.band.large',
} as const

// The edges the badge prints come from the same constants sizeBand compares against, so the copy
// cannot describe a band the code does not use.
const BAND_PARAMS: Record<keyof typeof BAND_KEY, Record<string, number>> = {
  tiny: { size: SIZE_BAND_KB.tiny },
  small: { from: SIZE_BAND_KB.tiny, to: SIZE_BAND_KB.small },
  medium: { from: SIZE_BAND_KB.small, to: SIZE_BAND_KB.medium },
  large: { size: SIZE_BAND_KB.medium },
}

export function VaultHistoryPanel({
  itemId,
  versions,
  limit,
  limitRefusal = null,
  pinRefusal = null,
  canWrite,
  locale,
  page = 1,
  formatSavedAt,
  formatSize,
  onRestore,
  onPin,
  onAcceptLimit,
  comparison = null,
  comparisonBytes,
  previousOpens = true,
  nextOpens = true,
  onCopyComparison,
}: VaultHistoryPanelProps) {
  const { t, dir } = useAppTranslator(locale)
  const [confirmRestore, setConfirmRestore] = useState<number | null>(null)
  const [showLargeDiff, setShowLargeDiff] = useState(false)
  const [revealed, setRevealed] = useState<{ field: string; at: number } | null>(null)
  const [copyConfirmed, setCopyConfirmed] = useState(false)
  const [now, setNow] = useState(() => Date.now())
  /**
   * The last pin the rules refused, and the sentence that explains it. A refused pin used to go
   * nowhere: the control looked like it worked and the version never became pinned.
   */
  const [localPinRefusal, setLocalPinRefusal] = useState<{
    refusal: 'pin-limit' | 'missing'
    max: number
  } | null>(null)

  useEffect(() => {
    if (!revealed) return
    const timer = setTimeout(() => setNow(Date.now()), REVEAL_SECONDS * 1000)
    return () => clearTimeout(timer)
  }, [revealed])

  const header = versionCountHeader(versions)
  const list = versionListPage({ versions, page })
  const limitState = normalizeVersionLimit(limit)
  /** The range to explain: this panel's own clamp first, then one the store reported. */
  const refusedRange = limitState.refusal === 'out-of-range' ? limitState.params : limitRefusal
  /** The pin the person was last refused, whichever side refused it. */
  const shownPinRefusal = pinRefusal ?? localPinRefusal
  // Bound to a name so the plural block is handed a number rather than a member the check cannot
  // prove finite (check-plural-args).
  const acceptLimit = limitState.limit
  const restoreTarget =
    confirmRestore === null ? null : versions.find((v) => v.version === confirmRestore)
  const restorePlan = restoreTarget
    ? restoreVersion({ versions, version: restoreTarget.version, canWrite })
    : null
  const availability = diffAvailability({ previousOpens, nextOpens })
  const guard = comparisonBytes ? diffGuard(comparisonBytes) : null
  const drawComparison =
    comparison !== null && availability.compares && (!guard?.needsConfirm || showLargeDiff)
  const secretFields = comparison
    ? comparison.fields.filter((f) => f.secret).map((f) => f.field)
    : []
  const copyDecision = comparisonCopyConfirm({ secretFields, confirmed: copyConfirmed })
  const revealState = revealed ? revealWindow({ revealedAt: revealed.at, now }) : null

  /** Ask the rules before the caller is told: a refused pin never reaches the store. */
  const pin = (version: number) => {
    const decision = pinVersion({ versions, version })
    if (!decision.pinned && decision.refusal) {
      setLocalPinRefusal({ refusal: decision.refusal, max: decision.params.max })
      return
    }
    setLocalPinRefusal(null)
    onPin?.(version)
  }

  return (
    <section dir={dir} className="flex flex-col gap-3" aria-labelledby={`vault-history-${itemId}`}>
      <header className="flex flex-wrap items-center justify-between gap-2">
        <h2 id={`vault-history-${itemId}`} className="text-sm font-semibold">
          {t('vaultitems.history.title')}
        </h2>
        <div className="flex items-center gap-2">
          <Badge>{t(header.key, { n: header.count })}</Badge>
          <Badge>{t('vaultitems.history.limit', { n: limitState.limit })}</Badge>
        </div>
      </header>

      {/* ENC-1079 rule 1: the count in force is the nearest edge of the range, and the person who
          asked for a different number is told the range rather than left to notice the change. The
          same sentence covers a store that clamped the number before the panel saw it. */}
      {refusedRange ? (
        <div role="status">
          <Callout tone="warning">
            {t('vaultitems.history.limitRange', refusedRange)}
            {onAcceptLimit ? (
              <div className="mt-2">
                <Button
                  size="sm"
                  variant="secondary"
                  data-testid="vault-history-accept-limit"
                  onClick={() => onAcceptLimit(acceptLimit)}
                >
                  {t('vaultitems.history.limitAccept', { n: acceptLimit })}
                </Button>
              </div>
            ) : null}
          </Callout>
        </div>
      ) : null}

      {/* ENC-383 rule 2: restore is not offered to a person who cannot write, and the reason is on
          the screen rather than behind a control that cannot be pressed. */}
      {!canWrite ? <Callout tone="info">{t('vaultitems.history.noWrite')}</Callout> : null}

      <ol className="flex flex-col divide-y divide-border">
        {list.entries.map((entry) => {
          const author = authorLabel(entry.author)
          const record = versions.find((v) => v.version === entry.version)
          return (
            <li
              key={entry.version}
              className="flex flex-wrap items-center justify-between gap-2 py-2"
            >
              <span className="flex items-center gap-2">
                <span className="font-mono text-xs">v{entry.version}</span>
                <span className="text-xs">{author.key ? t(author.key) : author.name}</span>
                <span className="text-xs text-tertiary">{formatSavedAt(entry.savedAt)}</span>
                <Badge>{t(BAND_KEY[entry.sizeBand], BAND_PARAMS[entry.sizeBand])}</Badge>
                {record?.pinned ? <Badge>{t('vaultitems.history.pinned')}</Badge> : null}
              </span>
              <span className="flex items-center gap-1">
                {onPin && record && !record.pinned && !record.inForce ? (
                  <Button
                    size="sm"
                    variant="ghost"
                    data-testid="vault-history-pin"
                    onClick={() => pin(entry.version)}
                  >
                    {t('vaultitems.history.pinAction')}
                  </Button>
                ) : null}
                {onRestore ? (
                  <Button
                    size="sm"
                    variant="ghost"
                    disabled={!canWrite}
                    onClick={() => setConfirmRestore(entry.version)}
                  >
                    {t('vaultitems.history.restoreAction')}
                  </Button>
                ) : null}
              </span>
            </li>
          )
        })}
      </ol>

      {/* ENC-381 rule 5: the refusal names the limit and the number, at the list it refused. */}
      {shownPinRefusal ? (
        <div role="status">
          <Callout tone="warning">
            {shownPinRefusal.refusal === 'pin-limit'
              ? t('vaultitems.history.pinLimit', { max: shownPinRefusal.max })
              : t('vaultitems.history.unopenable')}
          </Callout>
        </div>
      ) : null}

      {confirmRestore !== null && restorePlan ? (
        <Callout>
          <p>
            {restorePlan.allowed
              ? t('vaultitems.history.restored', { n: restorePlan.writesVersion ?? confirmRestore })
              : t(restorePlan.key)}
          </p>
          {restorePlan.allowed ? (
            <p className="text-xs text-tertiary">
              {t('vaultitems.history.count', { n: restorePlan.differenceCount })}
            </p>
          ) : null}
          <div className="mt-2 flex gap-2">
            <Button
              size="sm"
              disabled={!restorePlan.allowed}
              onClick={() => {
                if (restorePlan.allowed && onRestore) onRestore(confirmRestore)
                setConfirmRestore(null)
              }}
            >
              {t('vaultitems.history.restoreAction')}
            </Button>
            <Button size="sm" variant="ghost" onClick={() => setConfirmRestore(null)}>
              {t('vaultitems.history.cancel')}
            </Button>
          </div>
        </Callout>
      ) : null}

      {comparison ? (
        <section className="flex flex-col gap-2" aria-label={t('vaultitems.compare.title')}>
          <p className="text-xs text-tertiary">{t(comparisonWarning().key)}</p>
          {!availability.compares ? (
            <Callout>{t('vaultitems.compare.unavailable')}</Callout>
          ) : guard?.needsConfirm && !showLargeDiff ? (
            <Callout>
              <p>
                {t('vaultitems.compare.confirmLarge', { size: formatSize(guard.summaryCount) })}
              </p>
              <Button size="sm" onClick={() => setShowLargeDiff(true)}>
                {t('vaultitems.compare.showDiff')}
              </Button>
            </Callout>
          ) : null}
          {drawComparison ? (
            <>
              <ul className="flex flex-col gap-1">
                {comparison.fields.map((field) => {
                  const shown = revealed?.field === field.field && revealState?.visible
                  return (
                    <li key={field.field} className="flex flex-wrap items-center gap-2 text-xs">
                      <span className="font-mono">{field.field}</span>
                      <span>{field.changed ? t('vaultitems.compare.changed') : ''}</span>
                      {field.secret ? (
                        <span className="font-mono">{shown ? (field.next ?? '') : '••••••'}</span>
                      ) : (
                        <span className="font-mono">{field.next ?? ''}</span>
                      )}
                      {field.secret && field.changed && !shown ? (
                        <Button
                          size="sm"
                          variant="ghost"
                          onClick={() => setRevealed({ field: field.field, at: Date.now() })}
                        >
                          {t('vaultitems.compare.reveal')}
                        </Button>
                      ) : null}
                    </li>
                  )
                })}
              </ul>
              <div className="flex flex-wrap items-center gap-2">
                {copyConfirmed ? (
                  <Button
                    size="sm"
                    disabled={!copyDecision.allowed}
                    onClick={() => {
                      if (copyDecision.allowed && onCopyComparison) onCopyComparison(secretFields)
                    }}
                  >
                    {t('vaultitems.compare.copy')}
                  </Button>
                ) : (
                  <Button size="sm" variant="ghost" onClick={() => setCopyConfirmed(true)}>
                    {t('vaultitems.compare.copyConfirm', { fields: secretFields.join(', ') })}
                  </Button>
                )}
              </div>
            </>
          ) : null}
          <ul className="text-xs text-tertiary">
            {comparisonLimits().map((key) => (
              <li key={key}>{t(key)}</li>
            ))}
          </ul>
        </section>
      ) : null}

      <ul className="text-xs text-tertiary">
        {historyLimits().map((key) => (
          <li key={key}>{t(key)}</li>
        ))}
      </ul>
    </section>
  )
}
