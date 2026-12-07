'use client'

/**
 * Marketplace item page (MKT-301, MKT-302): facts, a live preview in an isolated root with direction and digit
 * switches, the contrast report with failing pairs first, what install changes, and the actions for the item's
 * state (Install, Update, Installed, Remove, Rollback, Unpublish). Installing never activates by itself.
 */
import React, { useCallback, useEffect, useState } from 'react'
import { currentAppLocale, formatMoment } from '@/lib/app-locale'
import { readDeviceStorage } from '@/lib/device-storage'
import { ArrowLeft, Download, History, ShieldAlert, ShieldCheck, Trash2 } from 'lucide-react'
import {
  Badge,
  Button,
  Callout,
  Modal,
  Panel,
  SelectField,
  Skeleton,
  TextArea,
  useToast,
} from '@/ui'
import { REPORT_REASONS, REPORT_REASON_LABEL_KEY } from '@learning-hub/core/online/reports'
import { ageParts, pendingFor, queueInstall, cancelQueued } from '@learning-hub/core/marketplace'
import { apiGet, apiSend } from '@/lib/transport'
import { getDeviceIdentity } from '@/lib/device'
import { readCatalogCache, removalBodyKey, type DetailResponse } from '@/lib/marketplace-client'
import {
  cacheDetail,
  dropCachedDetail,
  loadCachedDetail,
  loadQueue,
  saveQueue,
} from '@/lib/marketplace-offline-store'
import { offlineCopy, type OfflineLang } from '@/lib/marketplace-offline-copy'
import { clearQueuedUpdate } from '@/lib/marketplace-update-queue'
import { UPDATES_CHANGED_EVENT } from './UpdateQueuePanel'
import { QUEUE_CHANGED_EVENT, QUEUE_FLUSHED_EVENT } from './InstallQueuePanel'
import { formatNumber } from '@learning-hub/core/i18n/format-options'
import './marketplace-lane-catalogs'
import { writeFailureText } from '@/lib/write-failure'

type T = (key: string, params?: Record<string, string | number>) => string

/** The item's name from the last catalog page the reader saw, so an unsaved page can still be named. */
function nameFromSavedCatalog(id: string): string | null {
  const saved = readCatalogCache()
  return saved?.res.items.find((item) => item.id === id)?.name ?? null
}

function formatBytes(n: number): string {
  return n < 1024 ? `${n} B` : `${(n / 1024).toFixed(1)} KB`
}

/**
 * The preview applies the design's tokens as custom properties on one wrapper, so nothing leaks to the app.
 * Surfaces are mode-aware: the `--hub-*` tokens are the dark surfaces (they keep their dark values in the
 * light token map too, mirroring globals.css), so light mode reads the neutral ramp and a white card, and
 * dark mode reads the `--hub-*` surfaces. Text is always the mode's `--text-*` ramp, and the primary chip is
 * white on `--ac-strong`, the pair the contrast gate checks (`white-on-ac-strong`).
 */
function PreviewRoot({
  tokens,
  mode,
  dir,
  digits,
  t,
}: {
  tokens: Record<string, string>
  mode: 'light' | 'dark'
  dir: 'ltr' | 'rtl'
  digits: 'latn' | 'arab'
  t: T
}) {
  const style = tokens as React.CSSProperties
  const page = mode === 'light' ? 'var(--n-50)' : 'var(--hub-bg)'
  const card = mode === 'light' ? '#ffffff' : 'var(--hub-panel)'
  // The preview's digit switch goes through the one formatter, so the marketplace
  // stops carrying a second copy of the numeral rule (LAN-006, FMT-001).
  const num = (n: number) =>
    formatNumber(n, digits === 'arab' ? 'ar-EG' : 'en-US', undefined, digits)
  return (
    <div
      dir={dir}
      lang={dir === 'rtl' ? 'ar' : 'en'}
      style={{ ...style, background: page, color: 'var(--text-strong)' }}
      className="space-y-3 rounded-[20px] border border-black/5 p-4 dark:border-white/10"
      data-testid="marketplace-preview"
    >
      <div
        style={{ background: card, color: 'var(--text-body)' }}
        className="space-y-1 rounded-2xl p-3"
      >
        <p className="text-sm font-semibold" style={{ color: 'var(--text-strong)' }}>
          {t('marketplace.preview.card')}
        </p>
        <p className="text-xs opacity-80">{t('marketplace.preview.body', { n: 12 })}</p>
      </div>
      <div className="flex flex-wrap gap-2">
        <span
          style={{ background: 'var(--ac-strong)', color: '#fff' }}
          className="rounded-full px-3 py-1 text-xs font-semibold"
        >
          {t('marketplace.preview.primary')}
        </span>
        <span
          style={{ background: card, color: 'var(--text-body)' }}
          className="rounded-full px-3 py-1 text-xs"
        >
          {t('marketplace.preview.secondary')} · {num(2026)}
        </span>
      </div>
    </div>
  )
}

/**
 * Rule 8 (MKT-903): the two choices the update dialog offers when the installed copy carries the
 * person's own edits. Keeping their version applies nothing and leaves the update pending; keeping
 * both is the existing saveAsNew path, which installs the incoming version as its own design.
 */
export function UpdateOverEditsActions({
  t,
  busy,
  onKeepMine,
  onKeepBoth,
}: {
  t: T
  busy: boolean
  onKeepMine: () => void
  onKeepBoth: () => void
}) {
  return (
    <>
      <Button variant="ghost" onClick={onKeepMine}>
        {t('marketplace.update.keepMine')}
      </Button>
      <Button loading={busy} onClick={onKeepBoth}>
        {t('marketplace.update.saveNew')}
      </Button>
    </>
  )
}

export function MarketplaceDetail({
  id,
  t,
  onBack,
  pageDir = 'ltr',
}: {
  id: string
  t: T
  onBack: () => void
  pageDir?: 'ltr' | 'rtl'
}) {
  const copy = offlineCopy((pageDir === 'rtl' ? 'ar' : 'en') as OfflineLang)
  const { toast } = useToast()
  const [data, setData] = useState<DetailResponse | null>(null)
  // The read's own error, kept as it arrived: this surface only reads here, and the sentence it
  // used to build was a write's (#3953). The callout below owns the copy; this is what says
  // whether the read failed at all.
  const [error, setError] = useState<unknown>(null)
  const [busy, setBusy] = useState(false)
  const [dialog, setDialog] = useState<
    null | 'install' | 'update' | 'remove' | 'unpublish' | 'report'
  >(null)
  const [reportReason, setReportReason] = useState<string>(REPORT_REASONS[0])
  const [reportNote, setReportNote] = useState('')
  // Default the preview to the app's current theme (lh-theme, see ThemeSync); the selector overrides it.
  const [mode, setMode] = useState<'light' | 'dark'>(() =>
    typeof window !== 'undefined' && readDeviceStorage('lh-theme') === 'dark'
      ? 'dark'
      : 'light',
  )
  const [dir, setDir] = useState<'ltr' | 'rtl'>('ltr')
  const [digits, setDigits] = useState<'latn' | 'arab'>('latn')
  const [rollback, setRollback] = useState('')
  const [offline, setOffline] = useState(false)
  /** Set when the page on screen is the saved copy (MKT-900), with the time it was fetched. */
  const [savedAt, setSavedAt] = useState<string | null>(null)
  const [queuedVersion, setQueuedVersion] = useState<string | null>(null)

  const syncQueued = useCallback(() => {
    const device = getDeviceIdentity().deviceId
    setQueuedVersion(pendingFor(loadQueue(device), id)?.version ?? null)
  }, [id])

  const load = useCallback(async () => {
    try {
      const fresh = await apiGet<DetailResponse>(`/api/marketplace?id=${encodeURIComponent(id)}`)
      setData(fresh)
      setError(null)
      setOffline(false)
      setSavedAt(null)
      // MKT-900 rule 7: a withdrawn item leaves the saved pages on this successful refresh.
      if (fresh.withdrawn) dropCachedDetail(id)
      else cacheDetail(id, fresh as unknown as Record<string, unknown>)
    } catch (e) {
      const status = (e as { status?: unknown } | null)?.status
      if (status === 404) dropCachedDetail(id)
      // No http answer at all means the network is down, whatever navigator.onLine says.
      const down = (typeof navigator !== 'undefined' && !navigator.onLine) || status === undefined
      const saved = down ? loadCachedDetail(id) : null
      if (saved) {
        setData(saved.response as unknown as DetailResponse)
        setSavedAt(saved.fetchedAt)
        setError(null)
        setOffline(true)
        return
      }
      setOffline(down)
      setError(e)
    }
  }, [id])

  useEffect(() => {
    void load()
    syncQueued()
  }, [load, syncQueued])

  useEffect(() => {
    const again = () => {
      syncQueued()
      void load()
    }
    window.addEventListener('online', again)
    window.addEventListener(QUEUE_CHANGED_EVENT, syncQueued)
    window.addEventListener(QUEUE_FLUSHED_EVENT, again)
    return () => {
      window.removeEventListener('online', again)
      window.removeEventListener(QUEUE_CHANGED_EVENT, syncQueued)
      window.removeEventListener(QUEUE_FLUSHED_EVENT, again)
    }
  }, [load, syncQueued])

  /** MKT-901: an install asked for offline waits in the queue and runs when the connection returns. */
  function queueOffline(version: number) {
    const device = getDeviceIdentity().deviceId
    const next = queueInstall(loadQueue(device), id, String(version), Date.now())
    if (!next.ok) {
      toast({
        tone: 'warning',
        title: next.code === 'limit' ? copy.text('limit') : copy.text('duplicate'),
      })
      return
    }
    if (!saveQueue(next.queue, device)) {
      toast({ tone: 'danger', title: copy.text('noStorage') })
      return
    }
    window.dispatchEvent(new Event(QUEUE_CHANGED_EVENT))
    toast({ tone: 'success', title: copy.text('queued') })
  }

  function cancelOffline() {
    if (!queuedVersion) return
    const device = getDeviceIdentity().deviceId
    saveQueue(cancelQueued(loadQueue(device), id, queuedVersion), device)
    window.dispatchEvent(new Event(QUEUE_CHANGED_EVENT))
    toast({ tone: 'neutral', title: copy.text('cancelled') })
  }

  /** File one report for this listing (MKT-202). The server takes the reporter from the session. */
  async function report() {
    setBusy(true)
    try {
      await apiSend('/api/marketplace/reports', 'POST', {
        reportId: `${id}-${Date.now()}`,
        itemId: id,
        reason: reportReason,
        note: reportNote.trim() || undefined,
        engaged: Boolean(installed),
      })
      setDialog(null)
      setReportNote('')
      toast({ tone: 'success', title: t('marketplace.report.done') })
    } catch (e) {
      toast({
        tone: 'danger',
        title: t('marketplace.report.failed'),
        description: writeFailureText(e, 'failure.what.change'),
      })
    } finally {
      setBusy(false)
    }
  }

  /** Runs one marketplace action. Returns whether it succeeded, for callers with follow-up work. */
  async function act(body: Record<string, unknown>, done: string): Promise<boolean> {
    setBusy(true)
    try {
      await apiSend('/api/marketplace', 'POST', body)
      toast({ tone: 'success', title: done })
      setDialog(null)
      await load()
      return true
    } catch (e) {
      toast({
        tone: 'danger',
        title: t('marketplace.action.failed'),
        description: writeFailureText(e, 'failure.what.change'),
      })
      return false
    } finally {
      setBusy(false)
    }
  }

  const back = (
    <Button
      variant="ghost"
      icon={<ArrowLeft size={16} className="rtl:rotate-180" aria-hidden />}
      onClick={onBack}
    >
      {t('marketplace.back')}
    </Button>
  )

  if (error && !data) {
    // MKT-905 rules 4 and 7: offline, with nothing saved, says the details need a connection and offers a
    // retry that works once online. It never says the item was not found: offline is not the same as missing.
    const listName = offline ? nameFromSavedCatalog(id) : null
    return (
      <div className="space-y-3">
        {back}
        <Callout tone="warning" title={offline ? undefined : t('marketplace.detail.unavailable')}>
          {offline
            ? listName
              ? copy.text('detailNeedsConnection', { name: listName })
              : copy.text('detailNeedsConnectionBare')
            : t('marketplace.detail.missing')}
        </Callout>
        {offline && (
          <Button
            variant="secondary"
            disabled={typeof navigator !== 'undefined' && !navigator.onLine}
            onClick={() => void load()}
          >
            {typeof navigator !== 'undefined' && !navigator.onLine
              ? copy.text('retryWaiting')
              : copy.text('retry')}
          </Button>
        )}
      </div>
    )
  }
  if (!data)
    return (
      <div className="space-y-3">
        {back}
        <Skeleton className="h-72" />
      </div>
    )

  const { listing, state, installed, update, history, withdrawn } = data
  const canAct = !offline && !withdrawn

  return (
    <div className="space-y-4">
      {back}
      {savedAt && (
        <div data-testid="marketplace-saved-line">
          <Callout tone="neutral">
            {copy.text('offlineLine', { age: copy.age(ageParts(savedAt, Date.now())) })}
          </Callout>
        </div>
      )}
      {withdrawn && <Callout tone="warning">{t('marketplace.detail.withdrawn')}</Callout>}
      {state.notRecommended && (
        <Callout tone="danger" title={t('marketplace.detail.notRecommended')}>
          {t('marketplace.detail.notRecommendedBody')}
        </Callout>
      )}

      <div className="grid gap-4 lg:grid-cols-[minmax(0,3fr)_minmax(0,2fr)]">
        <Panel
          title={t('marketplace.preview.title')}
          actions={
            <div className="flex flex-wrap gap-2">
              <SelectField
                label={t('marketplace.preview.mode')}
                value={mode}
                onChange={(e) => setMode(e.target.value as 'light' | 'dark')}
              >
                <option value="light">{t('marketplace.preview.light')}</option>
                <option value="dark">{t('marketplace.preview.dark')}</option>
              </SelectField>
              <SelectField
                label={t('marketplace.preview.direction')}
                value={dir}
                onChange={(e) => setDir(e.target.value as 'ltr' | 'rtl')}
              >
                <option value="ltr">LTR</option>
                <option value="rtl">RTL</option>
              </SelectField>
              <SelectField
                label={t('marketplace.preview.digits')}
                value={digits}
                onChange={(e) => setDigits(e.target.value as 'latn' | 'arab')}
              >
                <option value="latn">123</option>
                <option value="arab">١٢٣</option>
              </SelectField>
            </div>
          }
        >
          <PreviewRoot tokens={data.preview[mode]} mode={mode} dir={dir} digits={digits} t={t} />
        </Panel>

        <Panel title={listing.name}>
          <p className="text-sm text-secondary" dir="auto">
            {listing.description || t('marketplace.detail.noDescription')}
          </p>
          <dl className="grid grid-cols-[auto_1fr] gap-x-4 gap-y-1.5 text-sm">
            <dt className="text-secondary">{t('marketplace.fact.type')}</dt>
            <dd>{t('marketplace.type.theme')}</dd>
            <dt className="text-secondary">{t('marketplace.fact.version')}</dt>
            <dd>{listing.version}</dd>
            <dt className="text-secondary">{t('marketplace.fact.updated')}</dt>
            <dd>{formatMoment(new Date(listing.updatedAt), currentAppLocale(), 'date') ?? ''}</dd>
            <dt className="text-secondary">{t('marketplace.fact.size')}</dt>
            <dd>{formatBytes(listing.sizeBytes)}</dd>
            <dt className="text-secondary">{t('marketplace.fact.license')}</dt>
            <dd>{t(`marketplace.license.${listing.license}`)}</dd>
            <dt className="text-secondary">{t('marketplace.fact.author')}</dt>
            <dd dir="auto">{listing.author || t('marketplace.author.unknown')}</dd>
            <dt className="text-secondary">{t('marketplace.fact.source')}</dt>
            <dd>{t(`marketplace.source.${listing.source}`)}</dd>
            {listing.installCount !== undefined && (
              <>
                <dt className="text-secondary">{t('marketplace.fact.installs')}</dt>
                <dd>{listing.installCount}</dd>
              </>
            )}
          </dl>
          <div className="flex flex-wrap gap-1.5">
            {listing.passesAA ? (
              <Badge tone="success" icon={<ShieldCheck size={12} aria-hidden />}>
                {t('marketplace.badge.aa')}
              </Badge>
            ) : (
              <Badge tone="warning" icon={<ShieldAlert size={12} aria-hidden />}>
                {t('marketplace.badge.notRecommended')}
              </Badge>
            )}
            {listing.supportsArabic && <Badge tone="cyan">{t('marketplace.badge.arabic')}</Badge>}
            {listing.tags.map((tag) => (
              <Badge key={tag}>{tag}</Badge>
            ))}
          </div>
          {listing.failingPairs.length > 0 && (
            <div>
              <h3 className="text-xs font-semibold uppercase text-secondary">
                {t('marketplace.contrast.failing')}
              </h3>
              <ul className="mt-1 list-disc ps-5 text-xs">
                {listing.failingPairs.map((p) => (
                  <li key={p}>{p}</li>
                ))}
              </ul>
            </div>
          )}
          <p className="text-sm text-secondary">{t('marketplace.detail.changes.theme')}</p>
          <div className="flex flex-wrap items-center gap-2">
            {state.primary === 'install' && !queuedVersion && (
              <Button
                icon={<Download size={16} aria-hidden />}
                disabled={offline ? withdrawn : !canAct}
                onClick={() => (offline ? queueOffline(listing.version) : setDialog('install'))}
              >
                {offline ? copy.text('queueInstall') : t('marketplace.action.install')}
              </Button>
            )}
            {queuedVersion && (
              <>
                <Badge tone="warning" data-testid="marketplace-pending-badge">
                  {copy.text('pending')}
                </Badge>
                <Button variant="ghost" onClick={cancelOffline}>
                  {copy.text('cancel')}
                </Button>
              </>
            )}
            {state.primary === 'update' && (
              <Button disabled={!canAct} onClick={() => setDialog('update')}>
                {t('marketplace.action.update', { version: listing.version })}
              </Button>
            )}
            {state.primary === 'installed' && (
              <Badge tone="success">{t('marketplace.badge.installed')}</Badge>
            )}
            {installed && (
              <Button
                variant="ghost"
                icon={<Trash2 size={16} aria-hidden />}
                disabled={busy}
                onClick={() => setDialog('remove')}
              >
                {t('marketplace.action.remove')}
              </Button>
            )}
            {listing.source === 'own' && !withdrawn && (
              <Button variant="ghost" disabled={busy} onClick={() => setDialog('unpublish')}>
                {t('marketplace.action.unpublish')}
              </Button>
            )}
            <Button variant="ghost" disabled={busy} onClick={() => setDialog('report')}>
              {t('marketplace.report.button')}
            </Button>
          </div>
          {queuedVersion && <p className="text-xs text-secondary">{copy.text('queuedHint')}</p>}
          {offline && state.primary !== 'install' && (
            <p className="text-xs text-secondary">{t('marketplace.stale.installOff')}</p>
          )}
          {installed && history.length > 1 && (
            <div className="flex flex-wrap items-end gap-2">
              <SelectField
                label={t('marketplace.rollback.label')}
                value={rollback}
                onChange={(e) => setRollback(e.target.value)}
              >
                <option value="">{t('marketplace.rollback.pick')}</option>
                {history
                  .filter((h) => h.version !== installed.version)
                  .map((h) => (
                    <option key={h.version} value={h.version}>
                      {t('marketplace.rollback.option', {
                        version: h.version,
                        date: formatMoment(new Date(h.savedAt), currentAppLocale(), 'date') ?? '',
                      })}
                    </option>
                  ))}
              </SelectField>
              <Button
                variant="secondary"
                icon={<History size={16} aria-hidden />}
                disabled={!rollback || busy}
                onClick={() =>
                  void act(
                    { action: 'rollback', id, version: Number(rollback) },
                    t('marketplace.rollback.done'),
                  ).then((ok) => {
                    /* Rule 6: a rollback clears any queued update for this theme. */
                    if (!ok) return
                    clearQueuedUpdate(id)
                    window.dispatchEvent(new Event(UPDATES_CHANGED_EVENT))
                  })
                }
              >
                {t('marketplace.rollback.apply')}
              </Button>
            </div>
          )}
        </Panel>
      </div>

      <Modal
        open={dialog === 'install'}
        onClose={() => setDialog(null)}
        title={t('marketplace.install.title', { name: listing.name })}
        description={t('marketplace.detail.changes.theme')}
        footer={
          <>
            <Button variant="ghost" onClick={() => setDialog(null)}>
              {t('marketplace.cancel')}
            </Button>
            <Button
              variant="secondary"
              loading={busy}
              onClick={() => void act({ action: 'install', id }, t('marketplace.install.done'))}
            >
              {t('marketplace.install.only')}
            </Button>
            <Button
              loading={busy}
              disabled={!state.canActivate}
              onClick={() =>
                void act(
                  { action: 'install', id, activate: true },
                  t('marketplace.install.doneActive'),
                )
              }
            >
              {t('marketplace.install.use')}
            </Button>
          </>
        }
      >
        <p className="text-sm text-secondary">{t('marketplace.install.note')}</p>
      </Modal>

      <Modal
        open={dialog === 'update'}
        onClose={() => setDialog(null)}
        title={t('marketplace.update.title', { from: update?.from ?? 0, to: update?.to ?? 0 })}
        footer={
          /* Rule 8 (MKT-903): over local edits the person chooses. Keeping their version applies
             nothing and leaves the update pending; keeping both is the existing saveAsNew path. */
          update?.editedLocally ? (
            <UpdateOverEditsActions
              t={t}
              busy={busy}
              onKeepMine={() => setDialog(null)}
              onKeepBoth={() =>
                void act({ action: 'update', id, saveAsNew: true }, t('marketplace.update.doneNew'))
              }
            />
          ) : (
            <>
              <Button variant="ghost" onClick={() => setDialog(null)}>
                {t('marketplace.cancel')}
              </Button>
              <Button
                loading={busy}
                onClick={() =>
                  void act({ action: 'update', id, saveAsNew: false }, t('marketplace.update.done'))
                }
              >
                {t('marketplace.update.apply')}
              </Button>
            </>
          )
        }
      >
        {update?.editedLocally && (
          <Callout tone="warning">{t('marketplace.update.edited')}</Callout>
        )}
        {update && (
          <ul className="mt-2 space-y-1 text-sm">
            <li>{t('marketplace.update.seeds', { n: update.summary.seeds.length })}</li>
            <li>{t('marketplace.update.tokens', { n: update.summary.tokens.length })}</li>
            <li>{t('marketplace.update.fonts', { n: update.summary.fonts.length })}</li>
            <li>{t('marketplace.update.shape', { n: update.summary.shape.length })}</li>
          </ul>
        )}
        <p className="mt-2 text-xs text-secondary">{t('marketplace.update.keeps')}</p>
      </Modal>

      <Modal
        open={dialog === 'remove'}
        onClose={() => setDialog(null)}
        title={t('marketplace.remove.title', { name: listing.name })}
        role="alertdialog"
        footer={
          <>
            <Button variant="ghost" onClick={() => setDialog(null)}>
              {t('marketplace.cancel')}
            </Button>
            <Button
              variant="danger"
              loading={busy}
              onClick={() => void act({ action: 'remove', id }, t('marketplace.remove.done'))}
            >
              {t('marketplace.action.remove')}
            </Button>
          </>
        }
      >
        <p className="text-sm text-secondary">{t(removalBodyKey(withdrawn))}</p>
      </Modal>

      <Modal
        open={dialog === 'report'}
        onClose={() => setDialog(null)}
        title={t('marketplace.report.title', { name: listing.name })}
        footer={
          <>
            <Button variant="ghost" onClick={() => setDialog(null)}>
              {t('marketplace.cancel')}
            </Button>
            <Button loading={busy} onClick={() => void report()}>
              {t('marketplace.report.send')}
            </Button>
          </>
        }
      >
        <SelectField
          label={t('marketplace.report.reason')}
          value={reportReason}
          onChange={(e) => setReportReason(e.currentTarget.value)}
        >
          {REPORT_REASONS.map((reason) => (
            <option key={reason} value={reason}>
              {t(REPORT_REASON_LABEL_KEY[reason])}
            </option>
          ))}
        </SelectField>
        <TextArea
          label={t('marketplace.report.note')}
          value={reportNote}
          onChange={(e) => setReportNote(e.currentTarget.value)}
        />
        <p className="mt-1 text-xs text-secondary">{t('marketplace.report.noteHint')}</p>
      </Modal>

      <Modal
        open={dialog === 'unpublish'}
        onClose={() => setDialog(null)}
        title={t('marketplace.unpublish.title', { name: listing.name })}
        role="alertdialog"
        footer={
          <>
            <Button variant="ghost" onClick={() => setDialog(null)}>
              {t('marketplace.cancel')}
            </Button>
            {/* Unpublishing is one click back from republishing, so it is the affirmative of its
                own confirmation, not a threat. Remove, in the dialog above, keeps the red. */}
            <Button
              variant="primary"
              loading={busy}
              onClick={() => void act({ action: 'unpublish', id }, t('marketplace.unpublish.done'))}
            >
              {t('marketplace.action.unpublish')}
            </Button>
          </>
        }
      >
        <p className="text-sm text-secondary">{t('marketplace.unpublish.body')}</p>
      </Modal>
    </div>
  )
}
