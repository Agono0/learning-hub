'use client'

/**
 * Channel detail: renders a hosted channel (or a local subscription copy)
 * with its current items and full version history.
 *
 * Route: /shared/detail?channelId=<id>. A query parameter, not a [channelId] segment,
 * because the native apps ship a STATIC export that cannot pre-render ids that only
 * exist at runtime (same convention as /tasks/projects/detail?id=).
 */
import { Suspense, useEffect, useState } from 'react'
import dynamic from 'next/dynamic'
import Link from 'next/link'
import { useSearchParams } from 'next/navigation'
import { apiSend } from '@/lib/transport'
import { useAppTranslator } from '@/lib/use-app-translator'
import { Badge, Button, Callout, Panel, PageHeader } from '@/ui'
import { LoadFailure } from '@/ui/LoadFailure'
// The report sheet is only needed once a subscriber asks to report a card, so it loads on the
// first open instead of riding in this route's eager graph. Its graph is 100 KB of core (#5943).
const CardReportSheet = dynamic(
  () => import('@/components/share/CardReportSheet').then((m) => ({ default: m.CardReportSheet })),
  { ssr: false },
)

type Manifest = {
  channelId: string
  type: string
  title: string
  description: string
  authorHandle: string
  visibility: 'link' | 'invite'
  createdAt: string
  currentVersion: number
  versions: {
    version: number
    publishedAt: string
    changelog: string
    checksum: string
    items: { id: string; content: Record<string, unknown>; revision: number }[]
  }[]
}

type LocalSubscription = {
  manifest: Manifest
  localVersion: number
}

const STORAGE_KEY = 'lh-share-channels-v1'

function itemTitle(content: Record<string, unknown>): string {
  const v = content.front ?? content.title ?? content.name ?? content.question
  return typeof v === 'string' && v.length > 0 ? v.slice(0, 120) : '(untitled item)'
}

function itemPreview(content: Record<string, unknown>): string {
  return Object.entries(content)
    .filter(([, v]) => typeof v === 'string')
    .slice(0, 4)
    .map(([k, v]) => `${k}: ${String(v).slice(0, 60)}`)
    .join(' · ')
}

export default function ChannelDetailPage() {
  return (
    <Suspense fallback={null}>
      <ChannelDetail />
    </Suspense>
  )
}

function ChannelDetail() {
  const channelId = useSearchParams().get('channelId') ?? ''
  const [manifest, setManifest] = useState<Manifest | null>(null)
  const [source, setSource] = useState<'hosted' | 'subscription' | null>(null)
  const [localVersion, setLocalVersion] = useState<number | null>(null)
  const [error, setError] = useState<'noId' | 'notFound' | 'unavailable' | null>(null)
  // The hosted read's rejection, kept so the screen can say the read failed instead of saying the
  // channel does not exist: `notFound` is an answer and a 500 is not (#2986).
  const [readFailure, setReadFailure] = useState<unknown>(null)
  const [attempt, setAttempt] = useState(0)
  const { t } = useAppTranslator()
  const [expandedVersion, setExpandedVersion] = useState<number | null>(null)
  // The card being reported, by the item id the channel's reports are keyed on (spec 10.108 RCE-001).
  const [reporting, setReporting] = useState<{ id: string; title: string } | null>(null)

  useEffect(() => {
    // retry counter: bumping it re-runs this effect
    void attempt
    let cancelled = false
    async function load() {
      setError(null)
      setReadFailure(null)
      if (!channelId) {
        setError('noId')
        return
      }
      let hostedFailure: unknown = null
      try {
        const res = await apiSend<{ ok: boolean; manifest?: Manifest }>(
          '/api/share-channels',
          'POST',
          { action: 'host-get', channelId },
        )
        if (!cancelled && res.ok && res.manifest) {
          setManifest(res.manifest)
          setSource('hosted')
          return
        }
      } catch (err) {
        // Remember it: if the local subscription copy is not there either, this was a read that
        // failed, not a channel that is gone.
        hostedFailure = err
      }
      try {
        const raw = window.localStorage.getItem(STORAGE_KEY)
        const subs = raw ? (JSON.parse(raw) as LocalSubscription[]) : []
        const sub = subs.find((s) => s.manifest.channelId === channelId)
        if (!cancelled && sub) {
          setManifest(sub.manifest)
          setLocalVersion(sub.localVersion)
          setSource('subscription')
          return
        }
      } catch {
        // ignore malformed storage
      }
      if (cancelled) return
      if (hostedFailure) {
        setReadFailure(hostedFailure)
        setError('unavailable')
        return
      }
      setError('notFound')
    }
    void load()
    return () => {
      cancelled = true
    }
  }, [channelId, attempt])

  if (error) {
    return (
      <div className="space-y-4">
        <PageHeader
          // The header is a sentence about the outcome, so it may not say "not found" when the
          // read itself failed.
          title={
            error === 'unavailable'
              ? t('sharedDetail.readFailedTitle')
              : t('sharedDetail.notFoundTitle')
          }
          subtitle={channelId}
        />
        {error === 'unavailable' ? (
          <LoadFailure
            error={readFailure}
            what={t('sharedDetail.readFailed.what')}
            onRetry={() => setAttempt((n) => n + 1)}
          />
        ) : (
          <Callout tone="warning">
            <p dir="auto" className="text-sm">
              {error === 'noId' ? t('sharedDetail.noId') : t('sharedDetail.notFound')}
            </p>
          </Callout>
        )}
        <Link href="/shared" className="text-sm text-ac-text underline">
          {t('sharedDetail.backToShared')}
        </Link>
      </div>
    )
  }

  if (!manifest) {
    return (
      <div className="space-y-4">
        <PageHeader title={t('sharedDetail.loadingTitle')} subtitle={channelId} />
        <p className="text-sm text-neutral-500">{t('sharedDetail.loading')}</p>
      </div>
    )
  }

  const current = manifest.versions.find((v) => v.version === manifest.currentVersion)

  return (
    <div className="space-y-4" data-testid="channel-detail">
      <PageHeader title={manifest.title} subtitle={manifest.description || manifest.channelId} />
      <div className="flex items-center gap-2">
        <Badge tone="accent">{manifest.type}</Badge>
        <Badge tone="neutral">{manifest.visibility}</Badge>
        <Badge tone="success">v{manifest.currentVersion}</Badge>
        {source === 'hosted' && <Badge tone="violet">{t('sharedDetail.hostedHere')}</Badge>}
        {source === 'subscription' && localVersion !== null && (
          <Badge tone={localVersion < manifest.currentVersion ? 'warning' : 'neutral'}>
            local v{localVersion}
          </Badge>
        )}
        <span className="text-xs text-neutral-500">
          {t('sharedDetail.by', { handle: manifest.authorHandle })}
        </span>
      </div>

      <Panel>
        <h3 className="text-sm font-medium">
          {t('sharedDetail.currentItems', { count: String(current?.items.length ?? 0) })}
        </h3>
        <ul className="mt-2 space-y-1">
          {(current?.items ?? []).slice(0, 100).map((i) => (
            <li
              key={i.id}
              className="rounded-lg border border-neutral-100 p-2"
              data-testid={`channel-item-${i.id}`}
            >
              <p className="text-sm font-medium">{itemTitle(i.content)}</p>
              <p className="truncate text-xs text-neutral-500">{itemPreview(i.content)}</p>
              <p className="text-xs text-neutral-400">
                {i.id} · rev {i.revision}
              </p>
              {/* The report action RCE-001 puts on a shared card: it is the subscriber's one channel
                  back upstream, so it shows on a subscription copy and not on a channel you host. */}
              {source === 'subscription' ? (
                <Button
                  variant="ghost"
                  size="sm"
                  className="mt-1"
                  onClick={() => setReporting({ id: i.id, title: itemTitle(i.content) })}
                  aria-label={`${t('l11b.report.action')}: ${itemTitle(i.content)}`}
                >
                  {t('l11b.report.action')}
                </Button>
              ) : null}
            </li>
          ))}
        </ul>
        {(current?.items.length ?? 0) > 100 && (
          <p className="mt-2 text-xs text-neutral-500">
            {t('sharedDetail.showingFirst', { shown: '100', total: String(current!.items.length) })}
          </p>
        )}
      </Panel>

      {reporting === null ? null : (
        // `reportsNotMonitored` is false because the channel manifest carries no such flag yet: RCE-002
        // has it gaining one, and until it does this screen must not claim either way.
        <CardReportSheet
          channelId={channelId}
          sourceKey={reporting.id}
          reportsNotMonitored={false}
          onClose={() => setReporting(null)}
        />
      )}

      <Panel>
        <h3 className="text-sm font-medium">
          {t('sharedDetail.versionHistory', { count: String(manifest.versions.length) })}
        </h3>
        <ul className="mt-2 space-y-2">
          {[...manifest.versions].reverse().map((v) => {
            const prev = manifest.versions[manifest.versions.indexOf(v) - 1]
            const prevIds = new Set((prev?.items ?? []).map((i) => i.id))
            const nextIds = new Set(v.items.map((i) => i.id))
            const added = v.items.filter((i) => !prevIds.has(i.id)).length
            const removed = prev ? prev.items.filter((i) => !nextIds.has(i.id)).length : 0
            const changed = v.items.filter((i) => {
              const p = prev?.items.find((x) => x.id === i.id)
              return p && JSON.stringify(p.content) !== JSON.stringify(i.content)
            }).length
            const expanded = expandedVersion === v.version
            return (
              <li key={v.version} className="rounded-lg border border-neutral-200 p-3">
                <button
                  type="button"
                  className="flex w-full items-center justify-between gap-3 text-start"
                  onClick={() => setExpandedVersion(expanded ? null : v.version)}
                  data-testid={`version-toggle-${v.version}`}
                >
                  <div>
                    <p className="text-sm font-medium">
                      v{v.version}
                      {v.version === manifest.currentVersion
                        ? ` ${t('sharedDetail.currentTag')}`
                        : ''}
                    </p>
                    <p className="text-xs text-neutral-500">
                      {v.publishedAt.slice(0, 10)} · {v.changelog || t('sharedDetail.noChangelog')}{' '}
                      · +{added} / -{removed} / ~{changed} ·{' '}
                      {t('sharedDetail.itemsCount', { count: v.items.length })}
                    </p>
                  </div>
                  <Badge tone="neutral">{v.checksum.slice(0, 8)}</Badge>
                </button>
                {expanded && (
                  <ul className="mt-2 space-y-1 border-t border-neutral-100 pt-2">
                    {v.items.slice(0, 50).map((i) => (
                      <li key={i.id} className="text-xs text-neutral-600">
                        <span className="font-medium">{itemTitle(i.content)}</span>{' '}
                        <span className="text-neutral-400">rev {i.revision}</span>
                      </li>
                    ))}
                    {v.items.length > 50 && (
                      <li className="text-xs text-neutral-400">
                        {t('sharedDetail.moreItems', { count: v.items.length - 50 })}
                      </li>
                    )}
                  </ul>
                )}
              </li>
            )
          })}
        </ul>
      </Panel>

      <Link href="/shared" className="text-sm text-ac-text underline">
        {t('sharedDetail.backToShared')}
      </Link>
    </div>
  )
}
