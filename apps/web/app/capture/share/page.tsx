'use client'

/**
 * /capture/share: the installed app's share target (spec 17.40 SNB-001), the scanned code safety
 * check (17.34 QRS-002) and the offline capture outbox with its offline data control (17.65).
 *
 * A shared item is written to the device outbox first and then sent, so going offline or a crash
 * never loses it. Scanned text is only classified here: nothing is opened, followed or looked up.
 */
import { useCallback, useEffect, useRef, useState } from 'react'
import { Share2 } from 'lucide-react'
import {
  classifyScan,
  enqueueCapture,
  failedBadge,
  retryFailed,
  scanToCapture,
  OUTBOX_MAX_ITEMS,
  type OutboxItem,
  type ScanResult,
  destinationFallback,
  isLongGap,
  queuedFromOutbox,
  reconcile,
  reconcileLine,
  summarizeDrain,
  arrivingCountAnnouncement,
  shareTargetAnnouncement,
  sheetControlLabel,
} from '@learning-hub/core/capture'
import { ShareStudio } from '@/components/capture/ShareStudio'
import { CaptureTools } from '@/components/capture/CaptureTools'
import { useOutboxScope } from '@/lib/outbox-scope'
import { apiGet } from '@/lib/transport'
import { writeClipboardText } from '@/lib/clipboard'
import { useStoredSetting } from '@/lib/settings-store'
import {
  OUTBOX_ACCOUNT,
  clearOfflineCaches,
  drainLocalOutbox,
  localOutboxStore,
  type HeldCapture,
} from '@/lib/capture-outbox-store'
import { Button } from '@/ui/Button'
import { Badge, Callout } from '@/ui/Feedback'
import { TextArea, TextField } from '@/ui/Field'
import { PageHeader } from '@/ui/PageHeader'
import { Panel } from '@/ui/Panel'
import { formatAppNumber } from '@/lib/format'
import { useAppTranslator } from '@/lib/use-app-translator'
// Registers this surface's lane catalogs in the route's own module graph: without it the keys
// below are words in the served HTML but render as keys again once the client hydrates, until
// `ensureAllLanes` resolves (#3797).
import '../capture-lane-catalogs'

const CAPTURE_PATH = '/api/hud/capture'
const DRAIN_MS = 30_000

/** "8 KB" or "1.4 MB" in the reader's digits. Under 1 MB it says KB, and never "0 KB" for a real size. */
function sizeLabel(bytes: number, locale: string): string {
  const ar = locale.startsWith('ar')
  const nf = { format: (n: number) => formatAppNumber(n, { maximumFractionDigits: 1 }) }
  if (bytes >= 1024 * 1024) {
    const mb = bytes / (1024 * 1024)
    return `${nf.format(mb >= 10 ? Math.round(mb) : Math.round(mb * 10) / 10)} ${ar ? 'م.ب' : 'MB'}`
  }
  return `${nf.format(Math.max(bytes > 0 ? 1 : 0, Math.round(bytes / 1024)))} ${ar ? 'ك.ب' : 'KB'}`
}

function heldText(h: HeldCapture): string {
  const text = (h.item.body as { text?: unknown } | null)?.text
  return typeof text === 'string' ? text : JSON.stringify(h.item.body)
}

/** Folder paths that still exist, or null when they cannot be read (then no destination is judged gone). */
async function liveDestinations(): Promise<Set<string> | null> {
  try {
    const tree = await apiGet<{ root: FolderNodeLike[] }>('/api/capture/organize/folders')
    const out = new Set<string>()
    const walk = (nodes: FolderNodeLike[]) =>
      nodes.forEach((n) => {
        out.add(n.path)
        walk(n.children ?? [])
      })
    walk(tree.root ?? [])
    return out
  } catch {
    return null
  }
}
interface FolderNodeLike {
  path: string
  children?: FolderNodeLike[]
}

function newClientId(): string {
  return `web-${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 10)}`
}

export default function CaptureSharePage() {
  // CAP-007: every capture panel reaches the app through `CaptureTools`, which this page
  // renders, so this one call covers the whole live capture surface.
  useOutboxScope()
  const locale = useStoredSetting<string>('language.locale')
  const { t, dir, locale: activeLocale } = useAppTranslator(locale)

  const [status, setStatus] = useState<string | null>(null)
  const [outbox, setOutbox] = useState<OutboxItem[]>([])
  const [held, setHeld] = useState<HeldCapture[]>([])
  const [copiedHeld, setCopiedHeld] = useState<string | null>(null)

  const refresh = useCallback(async () => {
    setOutbox(await localOutboxStore.list())
    setHeld(localOutboxStore.held?.() ?? [])
  }, [])

  const [summary, setSummary] = useState<string | null>(null)
  const [movedNote, setMovedNote] = useState<string | null>(null)
  const reconciling = useRef(false)

  // CAP-6: a drain after a gap of more than an hour reconciles. Rows whose destination is gone go to
  // the inbox first (with a note), then the drain runs and one line reports the four counts.
  const drain = useCallback(async () => {
    const mine = (await localOutboxStore.list()).filter(
      (i) => i.accountId === OUTBOX_ACCOUNT && i.state !== 'failed',
    )
    const oldest = mine.length > 0 ? Math.min(...mine.map((i) => i.queuedAt)) : null
    if (reconciling.current || !isLongGap(oldest, Date.now())) {
      await drainLocalOutbox()
      await refresh()
      return
    }
    reconciling.current = true
    try {
      const live = await liveDestinations()
      const plan = reconcile(queuedFromOutbox(mine, (id) => live === null || live.has(id)))
      const gone = new Set(plan.skipped.map((s) => s.split(':')[0]))
      for (const item of mine) {
        if (!gone.has(item.clientId)) continue
        const fb = destinationFallback({
          id: item.clientId,
          destinationId: String((item.body as { destinationId?: unknown }).destinationId ?? ''),
          destinationExists: false,
          hasAccess: true,
          duplicateOf: null,
          queuedAt: item.queuedAt,
        })
        await localOutboxStore.put({
          ...item,
          body: { ...(item.body as object), destinationId: fb.destinationId, movedFrom: fb.from },
        })
      }
      const res = await drainLocalOutbox()
      const ids = new Set(mine.map((i) => i.clientId))
      const reason =
        (await localOutboxStore.list())
          .filter((i) => ids.has(i.clientId) && i.state === 'failed')
          .map((i) => (i as { lastReason?: string }).lastReason)
          .find((r): r is string => typeof r === 'string') ?? null
      setSummary(reconcileLine(summarizeDrain(res, plan, reason), t))
      setMovedNote(gone.size > 0 ? t('capture.reliability.destinationGone') : null)
    } finally {
      reconciling.current = false
    }
    await refresh()
  }, [refresh, t, activeLocale])

  // Drain on load, on focus, when the network returns and every 30 seconds while open.
  useEffect(() => {
    void drain()
    const run = () => void drain()
    window.addEventListener('online', run)
    window.addEventListener('focus', run)
    const timer = window.setInterval(run, DRAIN_MS)
    return () => {
      window.removeEventListener('online', run)
      window.removeEventListener('focus', run)
      window.clearInterval(timer)
    }
  }, [drain])

  // One store, two surfaces: `ShareStudio` writes the same outbox this panel lists, and the panel
  // used to read it once on mount, so a row the sheet queued left this panel saying "Nothing is
  // waiting" over a capture the store held. Every change re-reads it now.
  useEffect(() => localOutboxStore.onChange(() => void refresh()), [refresh])

  const queue = useCallback(
    async (body: unknown) => {
      const clientId = newClientId()
      const r = await enqueueCapture(localOutboxStore, {
        clientId,
        accountId: OUTBOX_ACCOUNT,
        path: CAPTURE_PATH,
        body,
        now: Date.now(),
      })
      if (!r.ok) {
        setStatus(t('capture.reliability.queueFull', { max: OUTBOX_MAX_ITEMS }))
        return
      }
      // The device can refuse the write (full, or storage blocked). Saying "saved" then is a lie
      // about a capture that will not survive a reload, so the outbox panel shows a held row with
      // both numbers, the text, Copy and Retry instead.
      if (localOutboxStore.isHeld(clientId)) {
        setStatus(null)
        await refresh()
        return
      }
      const cleared = localOutboxStore.freedFor?.(clientId) ?? 0
      const res = await drainLocalOutbox()
      await refresh()
      const base = res.sent > 0 ? t('l6c.share.saved') : t('l6c.share.queued')
      setStatus(
        cleared > 0
          ? `${base} ${t('capture.reliability.cacheFreed', { freed: sizeLabel(cleared, activeLocale) })}`
          : base,
      )
    },
    [refresh, t],
  )

  // Scan check
  const [scanInput, setScanInput] = useState('')
  const [scanTitle, setScanTitle] = useState('')
  const [copied, setCopied] = useState(false)
  // A copy that wrote nothing says so: the guard reports whether anything landed, and a failed
  // copy used to look exactly like a button that was never pressed (#5661).
  const [copyFailed, setCopyFailed] = useState(false)
  const scan: ScanResult | null = scanInput.trim() ? classifyScan(scanInput) : null

  const saveScan = () => {
    if (!scan) return
    const body = scanToCapture(scan, scanTitle)
    if (!body) return
    void queue({
      ...body,
      sourceUrl: body.sourceUrl ?? '',
      sourceTitle: body.sourceTitle ?? undefined,
    })
  }
  const copyScan = async () => {
    if (!scan) return
    const written = await writeClipboardText(scan.raw)
    setCopied(written)
    setCopyFailed(!written)
  }

  const stateText = (s: OutboxItem['state']) =>
    s === 'failed'
      ? t('l6c.outbox.failed')
      : s === 'sending'
        ? t('l6c.outbox.sending')
        : t('l6c.outbox.waiting')

  const [offlineMsg, setOfflineMsg] = useState<string | null>(null)
  const clearOffline = async () => {
    setOfflineMsg(
      (await clearOfflineCaches()) === null
        ? t('l6c.offline.unavailable')
        : t('l6c.offline.cleared'),
    )
  }

  const copyHeld = async (h: HeldCapture) => {
    const written = await writeClipboardText(heldText(h))
    setCopiedHeld(written ? h.item.clientId : null)
    setCopyFailed(!written)
  }
  const retryHeld = async (h: HeldCapture) => {
    await localOutboxStore.retryHeld(h.item.clientId, { manual: true })
    await drain()
  }
  const heldNumbers = (h: HeldCapture) =>
    h.freedBytes > 0
      ? t('capture.reliability.held.numbers', {
          needed: sizeLabel(h.neededBytes, activeLocale),
          available: sizeLabel(h.availableBytes, activeLocale),
          freed: sizeLabel(h.freedBytes, activeLocale),
        })
      : t('capture.reliability.held.numbersNoCache', {
          needed: sizeLabel(h.neededBytes, activeLocale),
          available: sizeLabel(h.availableBytes, activeLocale),
        })

  // The count of items that arrived with this share, read from the address after load.
  const [shared, setShared] = useState(0)
  useEffect(() => {
    const q = new URLSearchParams(window.location.search)
    setShared(['text', 'url', 'file'].some((k) => (q.get(k) ?? '').trim() !== '') ? 1 : 0)
  }, [])
  const arriving =
    shared > 0
      ? shareTargetAnnouncement(t('l6c.title'), shared)
      : arrivingCountAnnouncement(outbox.length)
  const label = (c: Parameters<typeof sheetControlLabel>[0]) => t(sheetControlLabel(c).template)

  return (
    <div dir={dir} className="mx-auto max-w-2xl space-y-4">
      <PageHeader
        title={t('l6c.title')}
        subtitle={t('l6c.subtitle')}
        icon={<Share2 className="h-6 w-6 text-indigo-400" />}
      />

      <p role="status" aria-live="polite" aria-atomic="true" className="sr-only">
        {t(arriving.template, arriving.params)}
      </p>

      <ShareStudio />
      {status !== null && <Callout tone="success">{status}</Callout>}

      <Panel title={t('l6c.scan.title')}>
        <p className="text-sm text-tertiary">{t('l6c.scan.hint')}</p>
        <TextArea
          label={t('l6c.scan.input')}
          value={scanInput}
          onChange={(e) => {
            setScanInput(e.target.value)
            setCopied(false)
          }}
          rows={2}
          dir="ltr"
        />
        {scan && (
          <div className="space-y-3 rounded-[16px] border border-neutral-200 dark:border-white/10 p-3">
            <Badge tone={scan.kind === 'blocked' ? 'danger' : 'neutral'}>
              {t(`l6c.scan.kind.${scan.kind}`)}
            </Badge>
            {scan.kind === 'blocked' && <Callout tone="danger">{t('l6c.scan.blocked')}</Callout>}
            {scan.link && (
              <div className="space-y-2">
                <div className="text-sm text-tertiary">{t('l6c.scan.host')}</div>
                <div className="break-all text-2xl font-semibold" dir="ltr">
                  {scan.link.host}
                </div>
                {scan.link.clean ? (
                  <p className="text-sm">{t('l6c.scan.clean')}</p>
                ) : (
                  <ul className="list-disc space-y-1 ps-5 text-sm">
                    {scan.link.warnings.map((w) => (
                      <li key={w}>{t(`l6c.scan.w.${w}`)}</li>
                    ))}
                  </ul>
                )}
                <p className="text-xs text-tertiary">{t('l6c.scan.listNote')}</p>
              </div>
            )}
            {scan.kind === 'wifi' && <p className="text-sm">{t('l6c.scan.wifiNote')}</p>}
            {scan.kind !== 'blocked' && (
              <>
                <TextField
                  label={t('l6c.scan.title.label')}
                  value={scanTitle}
                  onChange={(e) => setScanTitle(e.target.value)}
                />
                <div className="flex flex-wrap gap-2">
                  <Button onClick={saveScan} aria-label={label('saveScan')}>
                    {t('l6c.share.save')}
                  </Button>
                  <Button
                    variant="secondary"
                    onClick={() => void copyScan()}
                    aria-label={label('copyScan')}
                  >
                    {copied ? t('l6c.scan.copied') : t('l6c.scan.copy')}
                  </Button>
                  {copyFailed ? (
                    <p role="alert" className="text-xs text-danger">
                      {t('l6c.scan.copyFailed')}
                    </p>
                  ) : null}
                  {scan.kind === 'url' && (
                    <a
                      className="btn-secondary inline-flex min-h-[44px] items-center px-3 text-sm"
                      href={scan.raw}
                      target="_blank"
                      rel="noopener noreferrer nofollow"
                      aria-label={label('openLink')}
                    >
                      {t('l6c.scan.open')}
                    </a>
                  )}
                </div>
              </>
            )}
          </div>
        )}
      </Panel>

      <CaptureTools />

      <Panel
        title={t('l6c.outbox.title')}
        actions={
          outbox.length > 0 ? <Badge tone="neutral">{failedBadge(outbox.length)}</Badge> : undefined
        }
      >
        {summary !== null && (
          <p className="text-sm" data-testid="reconcile-summary">
            {summary}
            {movedNote !== null && <span className="text-tertiary"> {movedNote}</span>}
          </p>
        )}
        {held.length > 0 && (
          <ul className="space-y-2" aria-label={t('l6c.outbox.title')}>
            {held.map((h) => (
              <li
                key={h.item.clientId}
                className="space-y-2 rounded-[16px] border border-rose-400/40 p-3 text-sm"
                data-testid="held-capture"
              >
                <p className="truncate font-medium" dir="auto">
                  {heldText(h).slice(0, 200)}
                </p>
                <p role="alert">{heldNumbers(h)}</p>
                <p className="text-tertiary">{t('l6c.share.held')}</p>
                <p className="text-xs text-tertiary">{t('capture.reliability.held.retryHint')}</p>
                <div className="flex flex-wrap gap-2">
                  <Button variant="secondary" onClick={() => void copyHeld(h)}>
                    {copiedHeld === h.item.clientId
                      ? t('capture.reliability.held.copied')
                      : t('capture.reliability.held.copy')}
                  </Button>
                  <Button variant="secondary" onClick={() => void retryHeld(h)}>
                    {t('capture.reliability.held.retry')}
                  </Button>
                </div>
              </li>
            ))}
          </ul>
        )}
        {outbox.length === 0 ? (
          <p className="text-sm text-tertiary">{t('l6c.outbox.empty')}</p>
        ) : (
          <>
            <ul className="space-y-2">
              {outbox.map((i) => (
                <li key={i.clientId} className="flex items-center justify-between gap-2 text-sm">
                  <span className="min-w-0 flex-1 truncate" dir="auto">
                    {String((i.body as { text?: string }).text ?? '')}
                  </span>
                  <span className="text-tertiary">{stateText(i.state)}</span>
                  <Button
                    variant="ghost"
                    aria-label={label('deleteItem')}
                    onClick={() => void localOutboxStore.remove(i.clientId).then(refresh)}
                  >
                    {t('l6c.outbox.delete')}
                  </Button>
                </li>
              ))}
            </ul>
            <Button
              variant="secondary"
              aria-label={label('retryAll')}
              onClick={() => void retryFailed(localOutboxStore, OUTBOX_ACCOUNT).then(drain)}
            >
              {t('l6c.outbox.retryAll')}
            </Button>
          </>
        )}
      </Panel>

      <Panel title={t('l6c.offline.title')}>
        <p className="text-sm">{t('l6c.offline.body')}</p>
        <Button
          variant="secondary"
          onClick={() => void clearOffline()}
          aria-label={label('clearOffline')}
        >
          {t('l6c.offline.clear')}
        </Button>
        {offlineMsg && <Callout>{offlineMsg}</Callout>}
      </Panel>
    </div>
  )
}
