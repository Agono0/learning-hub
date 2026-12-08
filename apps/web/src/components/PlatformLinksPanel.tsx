'use client'

/**
 * Links and shares, answered before anything is captured (spec 25, T4). The screen lists every deep
 * link the app answers to with a working example, checks a pasted link against the intake rules,
 * and classifies an incoming or outgoing share before a file is read.
 *
 * The answers come from `POST /api/platform/capabilities`, which calls the same core modules the
 * intake path calls: the deep-link registry and parser, the link gate's rate limiter, and the share
 * classifier with its metadata stripping. Nothing on this screen stores a link, a file name or a
 * payload; only the decision comes back.
 */
import { useCallback, useEffect, useState } from 'react'
import { useRouter } from 'next/navigation'
import { Link2, Share2 } from 'lucide-react'
import { Button, Skeleton } from '@/ui'
import { useAppTranslator } from '@/lib/use-app-translator'
import { apiGet, apiSend } from '@/lib/transport'
import { writeFailureText } from '@/lib/write-failure'
import { LoadFailure } from '@/ui/LoadFailure'
import { useAppTranslator } from '@/lib/use-app-translator'

interface LinkAction {
  action: string
  path: string
  confirmRequired: boolean
  needsAccount: boolean
  example: string
}

interface LinkInspection {
  ok: boolean
  bytes: number
  limitBytes: number
  route?: string
  confirmRequired?: boolean
  needsAccount?: boolean
  reason?: string
}

interface ShareInspection {
  decision: { accept: boolean; kind?: string; reason?: string; limitBytes?: number }
  preview: { kept: string[]; dropped: string[]; sizeBytes: number } | null
  limits: Record<string, number>
}

type ShareKind = 'text' | 'url' | 'image' | 'file'

/** How each share kind is named in the reader's language. */
const KIND_KEYS: Record<ShareKind, string> = {
  text: 'platform.links.share.kind.text',
  url: 'platform.links.share.kind.url',
  image: 'platform.links.share.kind.image',
  file: 'platform.links.share.kind.file',
}

export function PlatformLinksPanel() {
  const t = useAppTranslator().t
  const router = useRouter()
  const [actions, setActions] = useState<LinkAction[] | null>(null)
  const [actionsError, setActionsError] = useState<{ cause: unknown } | null>(null)
  const [link, setLink] = useState('learninghub://focus')
  const [inspection, setInspection] = useState<LinkInspection | null>(null)
  const [linkError, setLinkError] = useState<string | null>(null)
  const [kind, setKind] = useState<ShareKind>('file')
  const [mime, setMime] = useState('application/pdf')
  const [size, setSize] = useState('2048')
  const [sample, setSample] = useState('{"title":"Lesson","deviceId":"abc","content":"..."}')
  const [share, setShare] = useState<ShareInspection | null>(null)
  const [shareError, setShareError] = useState<string | null>(null)
  const [badSample, setBadSample] = useState(false)

  /** A share kind is a code on the wire; the reader sees the word for it. */
  const kindLabel = (value: string | undefined): string => {
    if (!value) return ''
    return value in KIND_KEYS ? t(KIND_KEYS[value as ShareKind]) : value
  }

  /** A list joined the reader's way, and a word for an empty one. */
  const joinList = (values: readonly string[]): string =>
    values.length === 0
      ? t('platform.links.share.nothing')
      : values.join(t('platform.links.share.listSeparator'))

  useEffect(() => {
    let live = true
    void (async () => {
      try {
        const result = await apiGet<{ ok: boolean; actions: LinkAction[] }>(
          '/api/platform/capabilities?action=link-actions',
        )
        if (live) setActions(result.actions)
      } catch (err) {
        if (live) {
          setActionsError({ cause: err })
        }
      }
    })()
    return () => {
      live = false
    }
  }, [])

  const checkLink = useCallback(async () => {
    setLinkError(null)
    try {
      const result = await apiSend<{ ok: boolean; link: LinkInspection }>(
        '/api/platform/capabilities',
        'POST',
        { action: 'link-inspect', link },
      )
      setInspection(result.link)
    } catch (err) {
      setInspection(null)
      setLinkError(writeFailureText(err, 'failure.what.change'))
    }
  }, [link])

  const checkShare = useCallback(async () => {
    setShareError(null)
    setBadSample(false)
    let parsedSample: unknown = null
    try {
      parsedSample = sample.trim() === '' ? null : JSON.parse(sample)
    } catch {
      setBadSample(true)
      parsedSample = null
    }
    try {
      const result = await apiSend<{ ok: boolean; share: ShareInspection }>(
        '/api/platform/capabilities',
        'POST',
        { action: 'share-incoming', kind, mime, sizeBytes: Number(size), sample: parsedSample },
      )
      setShare(result.share)
    } catch (err) {
      setShare(null)
      setShareError(writeFailureText(err, 'failure.what.change'))
    }
  }, [kind, mime, size, sample])

  return (
    <section className="space-y-4" aria-labelledby="platform-links-heading">
      <div>
        <h2 id="platform-links-heading" className="flex items-center gap-2 text-lg font-semibold">
          <Link2 aria-hidden className="size-5 text-tertiary" />
          {t('platform.links.title')}
        </h2>
        <p className="mt-1 max-w-2xl text-sm text-tertiary">{t('platform.links.subtitle')}</p>
      </div>

      {actionsError ? <LoadFailure error={actionsError.cause} what="failure.what.this" /> : null}

      {!actions && !actionsError ? <Skeleton className="h-24 w-full" /> : null}

      {actions ? (
        <div className="panel overflow-hidden">
          <table className="w-full border-collapse text-sm">
            <thead>
              <tr className="border-b border-(--ac-soft)">
                <th
                  scope="col"
                  className="p-2 text-start text-xs uppercase tracking-wider text-tertiary"
                >
                  {t('platform.links.col.action')}
                </th>
                <th
                  scope="col"
                  className="p-2 text-start text-xs uppercase tracking-wider text-tertiary"
                >
                  {t('platform.links.col.opens')}
                </th>
                <th
                  scope="col"
                  className="p-2 text-start text-xs uppercase tracking-wider text-tertiary"
                >
                  {t('platform.links.col.example')}
                </th>
                <th scope="col" className="p-2" />
              </tr>
            </thead>
            <tbody>
              {actions.map((action) => (
                <tr key={action.action} className="border-b border-(--ac-soft)/60 last:border-0">
                  <td className="p-2 font-mono text-xs">{action.action}</td>
                  <td className="p-2 font-mono text-xs">
                    {action.path}
                    {action.confirmRequired ? (
                      <span className="ms-2 text-tertiary">{t('platform.links.asksFirst')}</span>
                    ) : null}
                  </td>
                  <td className="p-2 font-mono text-xs text-tertiary">{action.example}</td>
                  <td className="p-2 text-end">
                    <Button size="sm" variant="secondary" onClick={() => router.push(action.path)}>
                      {t('platform.links.open')}
                    </Button>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      ) : null}

      <div className="panel space-y-2 p-4">
        <h3 className="text-sm font-semibold">{t('platform.links.checkLink.title')}</h3>
        <div className="flex flex-wrap items-end gap-2">
          <input
            className="w-80 rounded-md border border-(--ac-soft) bg-transparent px-2 py-1 font-mono text-sm"
            value={link}
            onChange={(event) => setLink(event.target.value)}
            aria-label={t('c6.platform.links.link.aria')}
          />
          <Button size="sm" variant="secondary" onClick={() => void checkLink()}>
            {t('platform.links.checkLink.action')}
          </Button>
        </div>
        {linkError ? (
          <p dir="auto" className="text-sm">
            {linkError}
          </p>
        ) : null}
        {inspection ? (
          <div className="rounded-lg border border-(--ac-soft)/70 p-3 text-sm">
            {inspection.ok ? (
              <>
                <p>
                  {t('platform.links.inspect.opens', { route: inspection.route ?? '' })}
                  {inspection.confirmRequired ? t('platform.links.inspect.afterConfirm') : ''}
                  {inspection.needsAccount ? t('platform.links.inspect.needsAccount') : ''}.
                </p>
                <p className="mt-1 text-xs text-tertiary">
                  {t('platform.links.inspect.size', {
                    bytes: inspection.bytes,
                    limitBytes: inspection.limitBytes,
                  })}
                </p>
              </>
            ) : (
              <>
                <p>{t('platform.links.inspect.refused')}</p>
                <p className="mt-1 font-mono text-xs text-tertiary">{inspection.reason}</p>
              </>
            )}
          </div>
        ) : null}
      </div>

      <div className="panel space-y-2 p-4">
        <h3 className="flex items-center gap-2 text-sm font-semibold">
          <Share2 aria-hidden className="size-4 text-tertiary" />
          {t('platform.links.share.title')}
        </h3>
        <div className="flex flex-wrap items-end gap-2">
          <label className="flex flex-col gap-1 text-xs text-tertiary">
            {t('platform.links.share.kind')}
            <select
              className="rounded-md border border-(--ac-soft) bg-transparent px-2 py-1 text-sm"
              value={kind}
              onChange={(event) => setKind(event.target.value as typeof kind)}
            >
              <option value="text">{t(KIND_KEYS.text)}</option>
              <option value="url">{t(KIND_KEYS.url)}</option>
              <option value="image">{t(KIND_KEYS.image)}</option>
              <option value="file">{t(KIND_KEYS.file)}</option>
            </select>
          </label>
          <label className="flex flex-col gap-1 text-xs text-tertiary">
            {t('platform.links.share.type')}
            <input
              className="w-48 rounded-md border border-(--ac-soft) bg-transparent px-2 py-1 font-mono text-sm"
              value={mime}
              onChange={(event) => setMime(event.target.value)}
            />
          </label>
          <label className="flex flex-col gap-1 text-xs text-tertiary">
            {t('platform.links.share.bytes')}
            <input
              className="w-28 rounded-md border border-(--ac-soft) bg-transparent px-2 py-1 text-sm"
              type="number"
              min={0}
              value={size}
              onChange={(event) => setSize(event.target.value)}
            />
          </label>
          <Button size="sm" variant="secondary" onClick={() => void checkShare()}>
            {t('platform.links.share.action')}
          </Button>
        </div>
        <label className="flex flex-col gap-1 text-xs text-tertiary">
          {t('platform.links.share.sample')}
          <textarea
            className="h-20 w-full rounded-md border border-(--ac-soft) bg-transparent p-2 font-mono text-xs"
            value={sample}
            onChange={(event) => setSample(event.target.value)}
          />
        </label>
        {badSample ? (
          <p dir="auto" className="text-sm">
            {t('platform.links.share.badSample')}
          </p>
        ) : null}
        {shareError ? (
          <p dir="auto" className="text-sm">
            {shareError}
          </p>
        ) : null}
        {share ? (
          <div className="rounded-lg border border-(--ac-soft)/70 p-3 text-sm">
            <p>
              {share.decision.accept
                ? t('platform.links.share.accepted', { kind: kindLabel(share.decision.kind) })
                : share.decision.limitBytes
                  ? t('platform.links.share.refusedLimit', {
                      reason: share.decision.reason ?? '',
                      limit: share.decision.limitBytes,
                    })
                  : t('platform.links.share.refused', { reason: share.decision.reason ?? '' })}
            </p>
            {share.preview ? (
              <>
                <p className="mt-1 text-xs text-tertiary">
                  {t('platform.links.share.kept', { list: joinList(share.preview.kept) })}
                </p>
                <p className="mt-1 text-xs text-tertiary">
                  {t('platform.links.share.dropped', { list: joinList(share.preview.dropped) })}
                </p>
              </>
            ) : null}
            <p className="mt-1 text-xs text-tertiary">
              {t('platform.links.share.limits', {
                list: Object.entries(share.limits)
                  .map(([key, value]) => `${key} ${value}`)
                  .join(t('platform.links.share.listSeparator')),
              })}
            </p>
          </div>
        ) : null}
      </div>
    </section>
  )
}
