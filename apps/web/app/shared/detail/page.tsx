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
import Link from 'next/link'
import { useSearchParams } from 'next/navigation'
import { apiSend } from '@/lib/transport'
import { Badge, Callout, Panel, PageHeader } from '@/ui'
import {
  CURRENT_ITEMS_CAP,
  VERSION_ITEMS_CAP,
  capList,
  diffRecipientVersions,
  isLocalBehind,
  recipientItemPreview,
  recipientItemTitle,
} from '@learning-hub/core/share-channels/recipient-pages'
import { useStoredSetting } from '@/lib/settings-store'
import { useAppTranslator } from '@/lib/use-app-translator'
import '@/components/share/share-lane-catalogs'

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

export default function ChannelDetailPage() {
  return (
    <Suspense fallback={null}>
      <ChannelDetail />
    </Suspense>
  )
}

function ChannelDetail() {
  const locale = useStoredSetting<string>('language.locale')
  const t = useAppTranslator(locale)
  const titleOf = (content: Record<string, unknown>) =>
    recipientItemTitle(content) ?? t.t('sl52.detail.untitled')
  const channelId = useSearchParams().get('channelId') ?? ''
  const [manifest, setManifest] = useState<Manifest | null>(null)
  const [source, setSource] = useState<'hosted' | 'subscription' | null>(null)
  const [localVersion, setLocalVersion] = useState<number | null>(null)
  const [error, setError] = useState<'noId' | 'unknown' | null>(null)
  const [expandedVersion, setExpandedVersion] = useState<number | null>(null)

  useEffect(() => {
    let cancelled = false
    async function load() {
      if (!channelId) {
        setError('noId')
        return
      }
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
      } catch {
        // fall through to local subscription lookup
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
      if (!cancelled) setError('unknown')
    }
    void load()
    return () => {
      cancelled = true
    }
  }, [channelId])

  if (error) {
    return (
      <div className="space-y-4">
        <PageHeader title={t.t('sl52.detail.notFoundTitle')} subtitle={channelId} />
        <Callout tone="warning">
          <p dir="auto" className="text-sm">
            {t.t(error === 'noId' ? 'sl52.detail.noId' : 'sl52.detail.unknown')}
          </p>
        </Callout>
        <Link href="/shared" className="text-sm text-ac-text underline">
          {t.t('sl52.detail.back')}
        </Link>
      </div>
    )
  }

  if (!manifest) {
    return (
      <div className="space-y-4">
        <PageHeader title={t.t('sl52.detail.loadingTitle')} subtitle={channelId} />
        <p className="text-sm text-neutral-500">{t.t('sl52.detail.loading')}</p>
      </div>
    )
  }

  const current = manifest.versions.find((v) => v.version === manifest.currentVersion)
  const currentItems = current?.items ?? []
  const currentCap = capList(currentItems, CURRENT_ITEMS_CAP)
  const diffRows = diffRecipientVersions(manifest.versions, manifest.currentVersion)

  return (
    <div className="space-y-4" data-testid="channel-detail">
      <PageHeader title={manifest.title} subtitle={manifest.description || manifest.channelId} />
      <div className="flex items-center gap-2">
        <Badge tone="accent">{manifest.type}</Badge>
        <Badge tone="neutral">{manifest.visibility}</Badge>
        <Badge tone="success">v{manifest.currentVersion}</Badge>
        {source === 'hosted' && <Badge tone="violet">{t.t('sl52.detail.hosted')}</Badge>}
        {source === 'subscription' && localVersion !== null && (
          <Badge
            tone={isLocalBehind(localVersion, manifest.currentVersion) ? 'warning' : 'neutral'}
          >
            {t.t('sl52.detail.localVersion', { version: localVersion })}
          </Badge>
        )}
        <span className="text-xs text-neutral-500">
          {t.t('sl52.detail.by', { author: manifest.authorHandle })}
        </span>
      </div>

      <Panel>
        <h3 className="text-sm font-medium">
          {t.t('sl52.detail.currentItems', { count: currentItems.length })}
        </h3>
        <ul className="mt-2 space-y-1">
          {currentCap.shown.map((i) => (
            <li
              key={i.id}
              className="rounded-lg border border-neutral-100 p-2"
              data-testid={`channel-item-${i.id}`}
            >
              <p className="text-sm font-medium">{titleOf(i.content)}</p>
              <p className="truncate text-xs text-neutral-500">{recipientItemPreview(i.content)}</p>
              <p className="text-xs text-neutral-400">
                {i.id} · {t.t('sl52.detail.rev', { revision: i.revision })}
              </p>
            </li>
          ))}
        </ul>
        {currentCap.hidden > 0 && (
          <p className="mt-2 text-xs text-neutral-500">
            {t.t('sl52.detail.firstOf', { shown: CURRENT_ITEMS_CAP, count: currentItems.length })}
          </p>
        )}
      </Panel>

      <Panel>
        <h3 className="text-sm font-medium">
          {t.t('sl52.detail.history', { count: manifest.versions.length })}
        </h3>
        <ul className="mt-2 space-y-2">
          {diffRows.map((row) => {
            const v = manifest.versions.find((x) => x.version === row.version)!
            const { added, removed, changed } = row
            const shownItems = capList(v.items, VERSION_ITEMS_CAP)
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
                      {row.isCurrent ? ` ${t.t('sl52.detail.current')}` : ''}
                    </p>
                    <p className="text-xs text-neutral-500">
                      {v.publishedAt.slice(0, 10)} · {v.changelog || t.t('sl52.detail.noChangelog')}{' '}
                      · +{added} / -{removed} / ~{changed} ·{' '}
                      {t.t('sl52.detail.versionItems', { count: row.itemCount })}
                    </p>
                  </div>
                  <Badge tone="neutral">{v.checksum.slice(0, 8)}</Badge>
                </button>
                {expanded && (
                  <ul className="mt-2 space-y-1 border-t border-neutral-100 pt-2">
                    {shownItems.shown.map((i) => (
                      <li key={i.id} className="text-xs text-neutral-600">
                        <span className="font-medium">{titleOf(i.content)}</span>{' '}
                        <span className="text-neutral-400">
                          {t.t('sl52.detail.rev', { revision: i.revision })}
                        </span>
                      </li>
                    ))}
                    {shownItems.hidden > 0 && (
                      <li className="text-xs text-neutral-400">
                        {t.t('sl52.detail.andMore', { count: shownItems.hidden })}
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
        {t.t('sl52.detail.back')}
      </Link>
    </div>
  )
}
