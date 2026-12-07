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
import { itemTitle, type ChannelManifestView } from './types'
import { useAppTranslator } from '@/lib/use-app-translator'
import './share-lane-catalogs'
import { writeFailureText } from '@/lib/write-failure'
import { LoadFailure } from '@/ui/LoadFailure'

type Stage = 'loading' | 'error' | 'closed' | 'ready' | 'joining' | 'joined'

/**
 * A line the page says about a failed read. A catalog key is stored unresolved and translated at
 * render, so the sentence follows the language it is read in; a message from the host or from the
 * transport is stored as the text it arrived as. The `load` callback below must not close over the
 * translator: it changes whenever a catalog lands, and re-running the load would take the page back
 * from "joined" to "loading" and offer Join again.
 */
type ShareMessage = { key: string } | { text: string }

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
  const [message, setMessage] = useState<ShareMessage | null>(null)
  // A read that failed keeps the error itself, so the shared <LoadFailure> can say whether a retry
  // helps and offer the read again. The other error stages here are answers, not failures - no host
  // address, no such channel, a channel the publisher closed - and keep their own words.
  const [readError, setReadError] = useState<unknown>(null)
  const [gate, setGate] = useState<string | null>(null)
  const [importedDeck, setImportedDeck] = useState<string | null>(null)
  const [importing, setImporting] = useState(false)
  const messageText = message === null ? null : 'key' in message ? t.t(message.key) : message.text

  const load = useCallback(async () => {
    setStage('loading')
    setMessage(null)
    setReadError(null)
    const host = hostBaseUrl ?? appOrigin()
    if (!host) {
      setStage('error')
      setMessage({ key: 'm1.share.noWebAddress' })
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
        setMessage(fetched.message ? { text: fetched.message } : null)
        return
      }
      const next = fetched.manifest
      if (!next) {
        setStage('error')
        setMessage({ key: 'm1.share.channelNotFound' })
        return
      }
      const access = await shareAction<{ allowed: boolean; reason?: string }>({
        action: 'check-access',
        manifest: next,
        ...(inviteToken ? { inviteToken } : {}),
      })
      setManifest(next)
      setGate(access.allowed ? null : (access.reason ?? 'This channel needs an invite.'))
      setStage('ready')
    } catch (err) {
      setStage('error')
      setReadError(err)
    }
  }, [channelId, hostBaseUrl, inviteToken])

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
      const text = writeFailureText(err, 'failure.what.change')
      if (text.toLowerCase().includes('already subscribed')) {
        setStage('joined')
        return
      }
      setStage('ready')
      setMessage({ text })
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
        setMessage({ text: result.error ?? 'The deck could not be created.' })
        return
      }
      setImportedDeck(result.deckName ?? 'your decks')
    } catch (err) {
      setMessage({ text: writeFailureText(err, 'failure.what.change') })
    } finally {
      setImporting(false)
    }
  }

  if (stage === 'loading') {
    return <p className="text-sm text-tertiary">Opening the shared channel…</p>
  }

  if (stage === 'closed') {
    return (
      <Panel title={t.t('l11b.close.deadTitle')}>
        <p className="text-sm text-secondary">{t.t('l11b.close.deadBody')}</p>
        <p className="text-sm">
          <Link className="underline" href="/shared">
            Back to Shared Materials
          </Link>
        </p>
      </Panel>
    )
  }

  if (stage === 'error') {
    return (
      <Panel title="This link did not open a channel">
        {readError ? (
          <LoadFailure error={readError} what="failure.what.link" onRetry={() => void load()} />
        ) : (
          <Callout tone="warning">{messageText ?? 'The host could not be reached.'}</Callout>
        )}
        <div className="flex gap-2">
          <Link className="underline" href="/shared">
            Back to Shared Materials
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
          <Badge tone="neutral">by {manifest.authorHandle}</Badge>
          <Badge tone="neutral">version {manifest.currentVersion}</Badge>
          <Badge tone={manifest.visibility === 'invite' ? 'accent' : 'neutral'}>
            {manifest.visibility === 'invite' ? 'Invite only' : 'Anyone with the link'}
          </Badge>
          <Badge tone="neutral">
            {latest?.items.length ?? 0} item{(latest?.items.length ?? 0) === 1 ? '' : 's'}
          </Badge>
        </div>
        {manifest.description && <p className="text-sm text-secondary">{manifest.description}</p>}
        {latest && latest.items.length > 0 && (
          <ul className="space-y-1 text-sm">
            {latest.items.slice(0, 5).map((item) => (
              <li key={item.id} className="truncate text-secondary">
                {itemTitle(item.content)}
              </li>
            ))}
            {latest.items.length > 5 && (
              <li className="text-xs text-tertiary">and {latest.items.length - 5} more</li>
            )}
          </ul>
        )}
        <Callout tone="neutral">
          Joining copies the material into your own library. Your notes, review schedule and
          progress stay yours, and a creator update never overwrites them.
        </Callout>
        {gate && <Callout tone="warning">{gate}</Callout>}
        {messageText && <Callout tone="warning">{messageText}</Callout>}
        {stage !== 'joined' ? (
          <Button disabled={stage === 'joining' || gate !== null} onClick={() => void join()}>
            {stage === 'joining' ? 'Joining…' : 'Join this channel'}
          </Button>
        ) : (
          <div className="space-y-3">
            <Callout tone="success">You are following this channel.</Callout>
            {importedDeck ? (
              <p className="text-sm text-secondary">Added to your decks as "{importedDeck}".</p>
            ) : (
              <Button variant="secondary" disabled={importing} onClick={() => void addToDecks()}>
                {importing ? 'Adding…' : 'Add it to my decks now'}
              </Button>
            )}
            <p className="text-sm">
              <Link className="underline" href="/shared">
                Open Shared Materials
              </Link>{' '}
              to review updates when the creator publishes them.
            </p>
          </div>
        )}
      </Panel>
    </div>
  )
}
