'use client'

/**
 * The join page flow: open a share link, see what the channel is, and join.
 *
 * Nothing is written until the person presses Join. The manifest is fetched
 * through the pinned outbound fetch in the handler, the invite gate is checked
 * before anything is shown, and the subscribe step records the subscription
 * (with its host and invite token) in the local database.
 */
import { useCallback, useEffect, useState } from 'react'

import { useStoredSetting } from '@/lib/settings-store'
import Link from 'next/link'
import { Badge, Button, Callout, Panel } from '@/ui'
import { appOrigin } from '@/lib/share-links'
import { shareAction } from './api'
import { recipientItemTitle } from '@learning-hub/core/share-channels/recipient-pages'
import type { ChannelManifestView } from './types'
import { useAppTranslator } from '@/lib/use-app-translator'
import './share-lane-catalogs'
import { writeFailureText } from '@/lib/write-failure'
import { loadFailureText } from '@/lib/load-failure'

type Stage = 'loading' | 'error' | 'closed' | 'ready' | 'joining' | 'joined'

export function JoinFlow({
  channelId,
  hostBaseUrl,
  inviteToken,
}: {
  channelId: string
  hostBaseUrl: string | null
  inviteToken: string | null
}) {
  const locale = useStoredSetting<string>('language.locale')
  const t = useAppTranslator(locale)
  const [stage, setStage] = useState<Stage>('loading')
  const [manifest, setManifest] = useState<ChannelManifestView | null>(null)
  const [message, setMessage] = useState<string | null>(null)
  const [gate, setGate] = useState<string | null>(null)
  const [importedDeck, setImportedDeck] = useState<string | null>(null)
  const [importing, setImporting] = useState(false)

  const load = useCallback(async () => {
    setStage('loading')
    setMessage(null)
    const host = hostBaseUrl ?? appOrigin()
    if (!host) {
      setStage('error')
      setMessage(t.t('sl52.join.noOrigin'))
      return
    }
    try {
      const fetched = await shareAction<{
        manifest: ChannelManifestView | null
        closed?: boolean
        message?: string
      }>({
        action: 'fetch-manifest',
        hostBaseUrl: host,
        channelId,
        ...(inviteToken ? { inviteToken } : {}),
      })
      if (fetched.closed) {
        // The publisher ended this share: say so plainly, with no tease of the
        // content, because the act was to stop publishing, not to leave a
        // storefront up.
        setStage('closed')
        setMessage(fetched.message ?? null)
        return
      }
      const next = fetched.manifest
      if (!next) {
        setStage('error')
        setMessage(t.t('sl52.join.notFound'))
        return
      }
      const access = await shareAction<{ allowed: boolean; reason?: string }>({
        action: 'check-access',
        manifest: next,
        ...(inviteToken ? { inviteToken } : {}),
      })
      setManifest(next)
      setGate(access.allowed ? null : (access.reason ?? t.t('sl52.join.needsInvite')))
      setStage('ready')
    } catch (err) {
      setStage('error')
      setMessage(loadFailureText(err, 'this link'))
    }
  }, [channelId, hostBaseUrl, inviteToken, t])

  useEffect(() => {
    void load()
  }, [load])

  async function join() {
    if (!manifest) return
    setStage('joining')
    setMessage(null)
    const host = hostBaseUrl ?? appOrigin()
    try {
      await shareAction({
        action: 'subscribe',
        manifest,
        ...(host ? { hostBaseUrl: host } : {}),
        ...(inviteToken ? { inviteToken } : {}),
      })
      setStage('joined')
    } catch (err) {
      const text = writeFailureText(err, 'that change')
      if (text.toLowerCase().includes('already subscribed')) {
        setStage('joined')
        return
      }
      setStage('ready')
      setMessage(text)
    }
  }

  async function addToDecks() {
    if (!manifest) return
    setImporting(true)
    setMessage(null)
    try {
      const result = await shareAction<{
        ok: boolean
        deckName?: string
        itemCount?: number
        error?: string
      }>({ action: 'import', channelId: manifest.channelId })
      if (!result.ok) {
        setMessage(result.error ?? t.t('sl52.join.importFailed'))
        return
      }
      setImportedDeck(result.deckName ?? t.t('sl52.join.yourDecks'))
    } catch (err) {
      setMessage(writeFailureText(err, 'that change'))
    } finally {
      setImporting(false)
    }
  }

  if (stage === 'loading') {
    return <p className="text-sm text-tertiary">{t.t('sl52.join.opening')}</p>
  }

  if (stage === 'closed') {
    return (
      <Panel title={t.t('l11b.close.deadTitle')}>
        <p className="text-sm text-secondary">{t.t('l11b.close.deadBody')}</p>
        <p className="text-sm">
          <Link className="underline" href="/shared">
            {t.t('sl52.detail.back')}
          </Link>
        </p>
      </Panel>
    )
  }

  if (stage === 'error') {
    return (
      <Panel title={t.t('sl52.join.errorTitle')}>
        <Callout tone="warning">{message ?? t.t('sl52.join.unreachable')}</Callout>
        <div className="flex gap-2">
          <Button variant="secondary" onClick={() => void load()}>
            {t.t('sl52.join.retry')}
          </Button>
          <Link className="underline" href="/shared">
            {t.t('sl52.detail.back')}
          </Link>
        </div>
      </Panel>
    )
  }

  if (!manifest) return null
  const latest = manifest.versions.find((v) => v.version === manifest.currentVersion)

  return (
    <div className="space-y-4">
      <Panel title={manifest.title}>
        <div className="flex flex-wrap items-center gap-2">
          <Badge tone="neutral">{t.t('sl52.join.author', { author: manifest.authorHandle })}</Badge>
          <Badge tone="neutral">
            {t.t('sl52.join.version', { version: manifest.currentVersion })}
          </Badge>
          <Badge tone={manifest.visibility === 'invite' ? 'accent' : 'neutral'}>
            {t.t(manifest.visibility === 'invite' ? 'sl52.join.invite' : 'sl52.join.anyone')}
          </Badge>
          <Badge tone="neutral">
            {t.t('sl52.join.itemCount', { count: latest?.items.length ?? 0 })}
          </Badge>
        </div>
        {manifest.description && <p className="text-sm text-secondary">{manifest.description}</p>}
        {latest && latest.items.length > 0 && (
          <ul className="space-y-1 text-sm">
            {latest.items.slice(0, 5).map((item) => (
              <li key={item.id} className="truncate text-secondary">
                {recipientItemTitle(item.content, 80) ?? t.t('sl52.detail.untitled')}
              </li>
            ))}
            {latest.items.length > 5 && (
              <li className="text-xs text-tertiary">
                {t.t('sl52.join.more', { count: latest.items.length - 5 })}
              </li>
            )}
          </ul>
        )}
        <Callout tone="neutral">{t.t('sl52.join.promise')}</Callout>
        {gate && <Callout tone="warning">{gate}</Callout>}
        {message && <Callout tone="warning">{message}</Callout>}
        {stage !== 'joined' ? (
          <Button disabled={stage === 'joining' || gate !== null} onClick={() => void join()}>
            {stage === 'joining' ? t.t('sl52.join.joining') : t.t('sl52.join.join')}
          </Button>
        ) : (
          <div className="space-y-3">
            <Callout tone="success">{t.t('sl52.join.joined')}</Callout>
            {importedDeck ? (
              <p className="text-sm text-secondary">
                {t.t('sl52.join.importedAs', { name: importedDeck })}
              </p>
            ) : (
              <Button variant="secondary" disabled={importing} onClick={() => void addToDecks()}>
                {importing ? t.t('sl52.join.adding') : t.t('sl52.join.addDecks')}
              </Button>
            )}
            <p className="text-sm">
              <Link className="underline" href="/shared">
                {t.t('sl52.join.openShared')}
              </Link>{' '}
              {t.t('sl52.join.openSharedTail')}
            </p>
          </div>
        )}
      </Panel>
    </div>
  )
}
