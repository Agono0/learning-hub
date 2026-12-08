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

export function PlatformLinksPanel() {
  const t = useAppTranslator().t
  const router = useRouter()
  const [actions, setActions] = useState<LinkAction[] | null>(null)
  const [actionsError, setActionsError] = useState<{ cause: unknown } | null>(null)
  const [link, setLink] = useState('learninghub://focus')
  const [inspection, setInspection] = useState<LinkInspection | null>(null)
  const [linkError, setLinkError] = useState<string | null>(null)
  const [kind, setKind] = useState<'text' | 'url' | 'image' | 'file'>('file')
  const [mime, setMime] = useState('application/pdf')
  const [size, setSize] = useState('2048')
  const [sample, setSample] = useState('{"title":"Lesson","deviceId":"abc","content":"..."}')
  const [share, setShare] = useState<ShareInspection | null>(null)
  const [shareError, setShareError] = useState<string | null>(null)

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
    let parsedSample: unknown = null
    try {
      parsedSample = sample.trim() === '' ? null : JSON.parse(sample)
    } catch {
      setShareError('The sample is not valid JSON, so only the size and type are checked.')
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

  // The intake layer answers with its own rule codes (`packages/core/src/platform-intake`), not
  // sentences: the parser's twelve rejections and the classifier's three. Each code is a literal
  // `t()` call: a key built from the code at render is invisible to
  // `scripts/gen-surface-catalogs.mjs` and paints as a dotted key in both languages.
  function linkReasonText(code: string | undefined): string {
    switch (code) {
      case 'not_a_string':
        return t('c6.platform.link.reason.not_a_string')
      case 'too_long':
        return t('c6.platform.link.reason.too_long')
      case 'empty':
        return t('c6.platform.link.reason.empty')
      case 'control_characters':
        return t('c6.platform.link.reason.control_characters')
      case 'unparseable':
        return t('c6.platform.link.reason.unparseable')
      case 'wrong_scheme':
        return t('c6.platform.link.reason.wrong_scheme')
      case 'credentials_in_url':
        return t('c6.platform.link.reason.credentials_in_url')
      case 'fragment_not_allowed':
        return t('c6.platform.link.reason.fragment_not_allowed')
      case 'unknown_action':
        return t('c6.platform.link.reason.unknown_action')
      case 'duplicate_parameter':
        return t('c6.platform.link.reason.duplicate_parameter')
      case 'invalid_parameter':
        return t('c6.platform.link.reason.invalid_parameter')
      case 'secret_parameter':
        return t('c6.platform.link.reason.secret_parameter')
      // A code this map does not know shows as itself, which is what every code did before.
      default:
        return code ?? ''
    }
  }

  function shareReasonText(code: string | undefined): string {
    switch (code) {
      case 'empty':
        return t('c6.platform.share.reason.empty')
      case 'unsupported_type':
        return t('c6.platform.share.reason.unsupported_type')
      case 'too_large':
        return t('c6.platform.share.reason.too_large')
      default:
        return code ?? ''
    }
  }

  return (
    <section className="space-y-4" aria-labelledby="platform-links-heading">
      <div>
        <h2 id="platform-links-heading" className="flex items-center gap-2 text-lg font-semibold">
          <Link2 aria-hidden className="size-5 text-tertiary" />
          Links and shares
        </h2>
        <p className="mt-1 max-w-2xl text-sm text-tertiary">
          Every deep link the app answers to, and what the intake layer decides about a link or a
          share before it is captured. A link that fails here is a link the app refuses.
        </p>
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
                  Action
                </th>
                <th
                  scope="col"
                  className="p-2 text-start text-xs uppercase tracking-wider text-tertiary"
                >
                  Opens
                </th>
                <th
                  scope="col"
                  className="p-2 text-start text-xs uppercase tracking-wider text-tertiary"
                >
                  Example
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
                      <span className="ms-2 text-tertiary">asks first</span>
                    ) : null}
                  </td>
                  <td className="p-2 font-mono text-xs text-tertiary">{action.example}</td>
                  <td className="p-2 text-end">
                    <Button size="sm" variant="secondary" onClick={() => router.push(action.path)}>
                      Open
                    </Button>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      ) : null}

      <div className="panel space-y-2 p-4">
        <h3 className="text-sm font-semibold">Check a link</h3>
        <div className="flex flex-wrap items-end gap-2">
          <input
            className="w-80 rounded-md border border-(--ac-soft) bg-transparent px-2 py-1 font-mono text-sm"
            value={link}
            onChange={(event) => setLink(event.target.value)}
            aria-label={t('c6.platform.links.link.aria')}
          />
          <Button size="sm" variant="secondary" onClick={() => void checkLink()}>
            Check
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
                  Opens <span className="font-mono text-xs">{inspection.route}</span>
                  {inspection.confirmRequired ? ', after a confirmation' : ''}
                  {inspection.needsAccount ? ', and needs an account' : ''}.
                </p>
                <p className="mt-1 text-xs text-tertiary">
                  {inspection.bytes} of {inspection.limitBytes} bytes.
                </p>
              </>
            ) : (
              <>
                <p>The app refuses this link.</p>
                <p className="mt-1 text-xs text-tertiary">{linkReasonText(inspection.reason)}</p>
              </>
            )}
          </div>
        ) : null}
      </div>

      <div className="panel space-y-2 p-4">
        <h3 className="flex items-center gap-2 text-sm font-semibold">
          <Share2 aria-hidden className="size-4 text-tertiary" />
          Check an incoming share
        </h3>
        <div className="flex flex-wrap items-end gap-2">
          <label className="flex flex-col gap-1 text-xs text-tertiary">
            Kind
            <select
              className="rounded-md border border-(--ac-soft) bg-transparent px-2 py-1 text-sm"
              value={kind}
              onChange={(event) => setKind(event.target.value as typeof kind)}
            >
              <option value="text">text</option>
              <option value="url">url</option>
              <option value="image">image</option>
              <option value="file">file</option>
            </select>
          </label>
          <label className="flex flex-col gap-1 text-xs text-tertiary">
            Type
            <input
              className="w-48 rounded-md border border-(--ac-soft) bg-transparent px-2 py-1 font-mono text-sm"
              value={mime}
              onChange={(event) => setMime(event.target.value)}
            />
          </label>
          <label className="flex flex-col gap-1 text-xs text-tertiary">
            Bytes
            <input
              className="w-28 rounded-md border border-(--ac-soft) bg-transparent px-2 py-1 text-sm"
              type="number"
              min={0}
              value={size}
              onChange={(event) => setSize(event.target.value)}
            />
          </label>
          <Button size="sm" variant="secondary" onClick={() => void checkShare()}>
            Check
          </Button>
        </div>
        <label className="flex flex-col gap-1 text-xs text-tertiary">
          Sample payload (what the capture flow would keep)
          <textarea
            className="h-20 w-full rounded-md border border-(--ac-soft) bg-transparent p-2 font-mono text-xs"
            value={sample}
            onChange={(event) => setSample(event.target.value)}
          />
        </label>
        {shareError ? (
          <p dir="auto" className="text-sm">
            {shareError}
          </p>
        ) : null}
        {share ? (
          <div className="rounded-lg border border-(--ac-soft)/70 p-3 text-sm">
            <p>
              {share.decision.accept
                ? t('c6.platform.share.accepted', { kind: share.decision.kind ?? '' })
                : share.decision.limitBytes
                  ? t('c6.platform.share.refusedLimit', {
                      reason: shareReasonText(share.decision.reason),
                      limit: share.decision.limitBytes,
                    })
                  : t('c6.platform.share.refused', {
                      reason: shareReasonText(share.decision.reason),
                    })}
            </p>
            {share.preview ? (
              <>
                <p className="mt-1 text-xs text-tertiary">
                  Kept: {share.preview.kept.join(', ') || 'nothing'}
                </p>
                <p className="mt-1 text-xs text-tertiary">
                  Dropped before sending: {share.preview.dropped.join(', ') || 'nothing'}
                </p>
              </>
            ) : null}
            <p className="mt-1 text-xs text-tertiary">
              Limits:{' '}
              {Object.entries(share.limits)
                .map(([key, value]) => `${key} ${value}`)
                .join(', ')}
            </p>
          </div>
        ) : null}
      </div>
    </section>
  )
}
