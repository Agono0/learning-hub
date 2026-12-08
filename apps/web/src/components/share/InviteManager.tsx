'use client'

/**
 * Creator-side invite links for one hosted channel.
 *
 * The token is derived on this device from a per-channel secret (kept in
 * localStorage, never sent anywhere). The hub stores only its SHA-256 hash,
 * so a link can be revoked here without touching the secret, and the hub can
 * refuse a revoked or unknown token before it serves anything.
 */
import { useCallback, useEffect, useState } from 'react'
import { issueInviteToken } from '@learning-hub/core/share-channels'
import { Badge, Button, Callout, EmptyState, TextField } from '@/ui'
import { LoadFailure } from '@/ui/LoadFailure'
import {
  copyToClipboard,
  newInviteSecret,
  readInviteSecret,
  shareLinkFor,
  writeInviteSecret,
} from '@/lib/share-links'
import { shareAction } from './api'
import type { InviteRowView } from './types'
import { writeFailureText } from '@/lib/write-failure'
import { useAppTranslator } from '@/lib/use-app-translator'

export function InviteManager({ channelId }: { channelId: string }) {
  const { t, dir } = useAppTranslator()
  const [invites, setInvites] = useState<InviteRowView[] | null>(null)
  const [label, setLabel] = useState('')
  const [busy, setBusy] = useState(false)
  const [error, setError] = useState<string | null>(null)
  /** The last failed read of the invite list. A write failure stays in `error`. */
  const [loadError, setLoadError] = useState<unknown>(null)
  const [createdLink, setCreatedLink] = useState<string | null>(null)

  const load = useCallback(async () => {
    setLoadError(null)
    try {
      const res = await shareAction<{ ok: boolean; invites: InviteRowView[] }>({
        action: 'invite-list',
        channelId,
      })
      setInvites(res.invites ?? [])
    } catch (err) {
      setLoadError(err)
    }
  }, [channelId])

  useEffect(() => {
    void load()
  }, [load])

  async function createInvite() {
    setBusy(true)
    setError(null)
    setCreatedLink(null)
    try {
      let secret = readInviteSecret(channelId)
      if (!secret) {
        secret = newInviteSecret()
        writeInviteSecret(channelId, secret)
      }
      const token = issueInviteToken(channelId, secret)
      const registered = await shareAction<{ ok: boolean; error?: string }>({
        action: 'invite-register',
        channelId,
        token,
        ...(label.trim() === '' ? {} : { label: label.trim() }),
      })
      if (!registered.ok) {
        setError(registered.error ?? t('l9.invites.manage.rejected'))
        return
      }
      const link = shareLinkFor({ channelId, inviteToken: token })
      setCreatedLink(link)
      if (link) await copyToClipboard(link)
      setLabel('')
      await load()
    } catch (err) {
      setError(writeFailureText(err, 'failure.what.change'))
    } finally {
      setBusy(false)
    }
  }

  async function revoke(tokenHash: string) {
    setError(null)
    await shareAction({ action: 'invite-revoke', channelId, tokenHash })
    await load()
  }

  async function revokeAll() {
    setError(null)
    await shareAction({ action: 'invite-revoke-all', channelId })
    setCreatedLink(null)
    await load()
  }

  return (
    <div className="space-y-3" dir={dir}>
      <div className="flex flex-wrap items-end gap-2">
        <TextField
          label={t('l9.invites.manage.label')}
          value={label}
          onChange={(e) => setLabel(e.target.value)}
          placeholder={t('l9.invites.manage.labelPlaceholder')}
        />
        <Button onClick={() => void createInvite()} disabled={busy}>
          {busy ? t('l9.invites.manage.creating') : t('l9.invites.manage.create')}
        </Button>
        {invites !== null && invites.some((i) => i.revokedAt === null) && (
          <Button variant="danger" onClick={() => void revokeAll()}>
            {t('l9.invites.manage.revokeAll')}
          </Button>
        )}
      </div>
      {createdLink && (
        <Callout tone="success">
          {t('l9.invites.manage.copied')}
        </Callout>
      )}
      {error && <Callout tone="warning">{error}</Callout>}
      {loadError !== null && (
        <LoadFailure error={loadError} what="failure.what.invites" onRetry={() => void load()} />
      )}
      {invites === null ? (
        loadError === null ? (
          <p className="text-sm text-tertiary">{t('l9.invites.manage.loading')}</p>
        ) : null
      ) : invites.length === 0 ? (
        <EmptyState title={t('l9.invites.manage.emptyShort')} />
      ) : (
        <ul className="space-y-2">
          {invites.map((invite) => (
            <li
              key={invite.tokenHash}
              className="flex flex-wrap items-center justify-between gap-2 rounded-[16px] border border-neutral-200 p-3 text-sm dark:border-(--hub-border)"
            >
              <span className="min-w-0">
                <span className="block truncate font-medium">
                  {invite.label || t('l9.invites.manage.untitled')}
                </span>
                <span className="block text-xs text-tertiary">
                  {invite.createdAt.slice(0, 16).replace('T', ' ')} ·{' '}
                  {invite.tokenHash.slice(0, 10)}…
                </span>
              </span>
              {invite.revokedAt ? (
                <Badge tone="neutral">{t('l9.invites.state.revoked')}</Badge>
              ) : (
                <Button variant="secondary" onClick={() => void revoke(invite.tokenHash)}>
                  {t('l9.invites.manage.revoke')}
                </Button>
              )}
            </li>
          ))}
        </ul>
      )}
    </div>
  )
}
