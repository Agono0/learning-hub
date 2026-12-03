'use client'

/**
 * /capture/share: the installed app's share target (spec 17.40 SNB-001), the scanned code safety
 * check (17.34 QRS-002) and the offline capture outbox with its offline data control (17.65).
 *
 * A shared item is written to the device outbox first and then sent, so going offline or a crash
 * never loses it. Scanned text is only classified here: nothing is opened, followed or looked up.
 */
import React, { useCallback, useEffect, useMemo, useState } from 'react'
import { Share2 } from 'lucide-react'
import { createTranslator } from '@learning-hub/core'
import {
  classifyScan,
  enqueueCapture,
  failedBadge,
  parseShare,
  retryFailed,
  scanToCapture,
  type OutboxItem,
  type ScanResult,
  type ShareIntake,
} from '@learning-hub/core/capture'
import { useStoredSetting } from '@/lib/settings-store'
import {
  OUTBOX_ACCOUNT,
  clearOfflineCaches,
  drainLocalOutbox,
  localOutboxStore,
} from '@/lib/capture-outbox-store'
import { Badge, Button, Callout, PageHeader, Panel, TextArea, TextField } from '@/ui'
import { DictateButton } from '@/components/capture/DictateButton'

const CAPTURE_PATH = '/api/hud/capture'
const DRAIN_MS = 30_000

function newClientId(): string {
  return `web-${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 10)}`
}

export default function CaptureSharePage() {
  const locale = useStoredSetting<string>('language.locale')
  const { t, dir } = useMemo(() => createTranslator(locale), [locale])

  const [intake, setIntake] = useState<ShareIntake | null>(null)
  const [text, setText] = useState('')
  const [status, setStatus] = useState<string | null>(null)
  const [outbox, setOutbox] = useState<OutboxItem[]>([])

  const refresh = useCallback(async () => setOutbox(await localOutboxStore.list()), [])

  const drain = useCallback(async () => {
    await drainLocalOutbox()
    await refresh()
  }, [refresh])

  // Read the share target values once, from the address.
  useEffect(() => {
    const q = new URLSearchParams(window.location.search)
    if (!q.has('title') && !q.has('text') && !q.has('url')) return
    const r = parseShare({ title: q.get('title'), text: q.get('text'), url: q.get('url') })
    setIntake(r)
    if (r.ok) setText(r.capture.text)
  }, [])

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

  const queue = useCallback(
    async (body: unknown) => {
      const r = await enqueueCapture(localOutboxStore, {
        clientId: newClientId(),
        accountId: OUTBOX_ACCOUNT,
        path: CAPTURE_PATH,
        body,
        now: Date.now(),
      })
      if (!r.ok) {
        setStatus(t('l6c.share.full'))
        return
      }
      const res = await drainLocalOutbox()
      await refresh()
      setStatus(res.sent > 0 ? t('l6c.share.saved') : t('l6c.share.queued'))
    },
    [refresh, t],
  )

  const saveShare = () => {
    if (!intake?.ok) return
    const c = intake.capture
    void queue({
      text: text.trim() || c.text,
      sourceUrl: c.sourceUrl ?? '',
      sourceTitle: c.sourceTitle ?? undefined,
      tags: c.tags,
    })
  }

  // Scan check
  const [scanInput, setScanInput] = useState('')
  const [scanTitle, setScanTitle] = useState('')
  const [copied, setCopied] = useState(false)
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
    try {
      await navigator.clipboard.writeText(scan.raw)
      setCopied(true)
    } catch {
      setCopied(false)
    }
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
      (await clearOfflineCaches()) ? t('l6c.offline.cleared') : t('l6c.offline.unavailable'),
    )
  }

  return (
    <div dir={dir} className="mx-auto max-w-2xl space-y-4 p-4">
      <PageHeader
        title={t('l6c.title')}
        subtitle={t('l6c.subtitle')}
        icon={<Share2 className="h-6 w-6 text-indigo-400" />}
      />

      <Panel title={t('l6c.share.title')}>
        {!intake ? (
          <p className="text-sm text-tertiary">{t('l6c.share.none')}</p>
        ) : !intake.ok ? (
          <Callout tone="warning">
            {intake.reason === 'blocked_url' ? t('l6c.share.blocked') : t('l6c.share.none')}
          </Callout>
        ) : (
          <div className="space-y-3">
            <TextArea
              label={t('l6c.share.text')}
              value={text}
              onChange={(e) => setText(e.target.value)}
              rows={4}
            />
            {/* The second place capture happens, so it gets the same gate and the same refusals. */}
            <DictateButton value={text} onChange={setText} />
            {intake.capture.sourceUrl && (
              <p className="break-all text-sm">
                <span className="text-tertiary">{t('l6c.share.source')}: </span>
                <bdi dir="ltr">{intake.capture.sourceUrl}</bdi>
              </p>
            )}
            {intake.capture.truncated && (
              <Callout tone="warning">{t('l6c.share.truncated')}</Callout>
            )}
            <Button onClick={saveShare}>{t('l6c.share.save')}</Button>
          </div>
        )}
        {status && <Callout tone="success">{status}</Callout>}
      </Panel>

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
          <div className="space-y-3 rounded-[16px] border border-white/10 p-3">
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
                  <Button onClick={saveScan}>{t('l6c.share.save')}</Button>
                  <Button variant="secondary" onClick={() => void copyScan()}>
                    {copied ? t('l6c.scan.copied') : t('l6c.scan.copy')}
                  </Button>
                  {scan.kind === 'url' && (
                    <a
                      className="btn-secondary inline-flex min-h-[44px] items-center px-3 text-sm"
                      href={scan.raw}
                      target="_blank"
                      rel="noopener noreferrer nofollow"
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

      <Panel
        title={t('l6c.outbox.title')}
        actions={
          outbox.length > 0 ? <Badge tone="neutral">{failedBadge(outbox.length)}</Badge> : undefined
        }
      >
        {outbox.length === 0 ? (
          <p className="text-sm text-tertiary">{t('l6c.outbox.empty')}</p>
        ) : (
          <>
            <ul className="space-y-2">
              {outbox.map((i) => (
                <li key={i.clientId} className="flex items-center justify-between gap-2 text-sm">
                  <span className="min-w-0 flex-1 truncate">
                    {String((i.body as { text?: string }).text ?? '')}
                  </span>
                  <span className="text-tertiary">{stateText(i.state)}</span>
                  <Button
                    variant="ghost"
                    onClick={() => void localOutboxStore.remove(i.clientId).then(refresh)}
                  >
                    {t('l6c.outbox.delete')}
                  </Button>
                </li>
              ))}
            </ul>
            <Button
              variant="secondary"
              onClick={() => void retryFailed(localOutboxStore, OUTBOX_ACCOUNT).then(drain)}
            >
              {t('l6c.outbox.retryAll')}
            </Button>
          </>
        )}
      </Panel>

      <Panel title={t('l6c.offline.title')}>
        <p className="text-sm">{t('l6c.offline.body')}</p>
        <Button variant="secondary" onClick={() => void clearOffline()}>
          {t('l6c.offline.clear')}
        </Button>
        {offlineMsg && <Callout>{offlineMsg}</Callout>}
      </Panel>
    </div>
  )
}
