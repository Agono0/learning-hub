'use client'

/**
 * Invitation mail delivery state on `/settings/admin` (WS-2, MLG-001 to MLG-003). Each open
 * invitation's mail as the mail system reported it, the bounce in plain words, only the actions
 * that state allows, and a resend that is rate limited with the next allowed time stated.
 */
import { useCallback, useEffect, useState } from 'react'
import { Button, Callout, Panel, Skeleton } from '@/ui'
import { apiGet, apiSend } from '@/lib/transport'

type T = (key: string, params?: Record<string, string | number>) => string

interface MailRow {
  inviteId: string
  address: string
  role: string
  expiresAt: string
  state: 'sending' | 'sent' | 'delivered' | 'bounced' | 'complained'
  stateAt: string
  sendCount: number
  bounceKind: 'address_rejected' | 'mailbox_full' | 'server_refused' | null
  actions: ('fix_address' | 'resend' | 'revoke')[]
  resend: { allowed: boolean; nextAllowedAt: string | null; reason: string }
  addressMarked: boolean
  addressLine: string
  repeatLine: string
}

export function InviteMailPanel({ workspaceId, t }: { workspaceId: string; t: T }) {
  const [rows, setRows] = useState<MailRow[] | null>(null)
  const [failed, setFailed] = useState(false)
  const [busy, setBusy] = useState<string | null>(null)
  const [notice, setNotice] = useState<string | null>(null)
  // The three invitation actions take the caller's own member id: the handler checks the claim
  // against the member the body names, so the id has to come from the server and not the client.
  const [actorId, setActorId] = useState<string | null>(null)

  const load = useCallback(async () => {
    try {
      const body = await apiGet<{ rows: MailRow[] }>('/api/admin/invite-mail', { workspaceId })
      setRows(body.rows)
      setFailed(false)
    } catch {
      setFailed(true)
    }
  }, [workspaceId])

  useEffect(() => {
    void (async () => {
      try {
        const who = await apiGet<{ members: { id: string }[]; selfMemberId: string | null }>(
          '/api/admin/members',
          { workspaceId },
        )
        setActorId(who.selfMemberId)
      } catch {
        // The actions below stay disabled; the mail list still reads on its own.
        setActorId(null)
      }
    })()
  }, [workspaceId])

  useEffect(() => {
    void load()
  }, [load])

  const resend = useCallback(
    async (inviteId: string) => {
      setBusy(inviteId)
      setNotice(null)
      try {
        await apiSend('/api/admin/invite-mail', 'POST', { workspaceId, inviteId })
        await load()
      } catch {
        setNotice(t('s6e.mail.resendFailed'))
      } finally {
        setBusy(null)
      }
    },
    [workspaceId, load, t],
  )

  // The invitation itself, not its mail: a new token (the old one dies), seven more days, or a
  // revoke. Each is the route that has always existed for it and had no control to reach it.
  const act = useCallback(
    async (path: string, inviteId: string) => {
      if (!actorId) return
      setBusy(inviteId)
      setNotice(null)
      try {
        await apiSend(path, 'POST', { workspaceId, actorId, inviteId })
        await load()
      } catch {
        setNotice(t('s6e.mail.actionFailed'))
      } finally {
        setBusy(null)
      }
    },
    [workspaceId, actorId, load, t],
  )

  if (failed)
    return (
      <div className="space-y-2">
        {/* A failed read is not a refusal: this says what did not load, not who may see it. */}
        <Callout tone="warning">{t('security.readFailed')}</Callout>
        <Button variant="secondary" onClick={() => void load()}>
          {t('security.readFailed.retry')}
        </Button>
      </div>
    )
  if (!rows) return <Skeleton className="h-24 w-full" />

  return (
    <Panel title={t('s6e.mail.title')} description={t('s6e.mail.body')} data-testid="invite-mail">
      {rows.length === 0 ? (
        <p className="text-sm">{t('s6e.mail.none')}</p>
      ) : (
        <ul className="space-y-3">
          {rows.map((row) => (
            <li key={row.inviteId} className="space-y-1">
              <p className="text-sm" dir="auto">
                {row.address}
              </p>
              <p className="text-xs">
                {t(`s6e.mail.state.${row.state}`)} · {t('s6e.mail.sends', { count: row.sendCount })}
              </p>
              {row.state === 'delivered' ? (
                <p className="text-xs text-tertiary">{t('s6e.mail.deliveredNote')}</p>
              ) : null}
              {row.state === 'bounced' ? (
                <p className="text-xs text-tertiary">
                  {t(`s6e.mail.bounce.${row.bounceKind ?? 'server_refused'}`)}
                </p>
              ) : null}
              {row.state === 'complained' ? (
                <p className="text-xs text-tertiary">{t('s6e.mail.complaintNote')}</p>
              ) : null}
              {row.addressMarked && row.addressLine ? (
                <p className="text-xs text-tertiary">{row.addressLine}</p>
              ) : null}
              {row.repeatLine ? <p className="text-xs text-tertiary">{row.repeatLine}</p> : null}
              <ul className="list-disc ps-5 text-xs">
                {row.actions.map((action) => (
                  <li key={action}>{t(`s6e.mail.action.${action}`)}</li>
                ))}
              </ul>
              <div className="flex flex-wrap gap-2">
                <Button
                  variant="secondary"
                  disabled={busy === row.inviteId || !actorId}
                  onClick={() => void act('/api/workspaces/invites/resend', row.inviteId)}
                >
                  {t('s6e.mail.newLink')}
                </Button>
                <Button
                  variant="secondary"
                  disabled={
                    busy === row.inviteId || !actorId || Date.parse(row.expiresAt) <= Date.now()
                  }
                  onClick={() => void act('/api/workspaces/invites/extend', row.inviteId)}
                >
                  {t('s6e.mail.extend')}
                </Button>
                <Button
                  variant="secondary"
                  disabled={busy === row.inviteId || !actorId}
                  onClick={() => void act('/api/workspaces/invites/revoke', row.inviteId)}
                >
                  {t('s6e.mail.action.revoke')}
                </Button>
              </div>
              {row.resend.allowed ? (
                <Button disabled={busy === row.inviteId} onClick={() => void resend(row.inviteId)}>
                  {t('s6e.mail.resend')}
                </Button>
              ) : row.resend.nextAllowedAt ? (
                <p className="text-xs text-tertiary">
                  {t('s6e.mail.resendLater', { at: row.resend.nextAllowedAt })}
                </p>
              ) : null}
              {notice ? <p className="text-xs text-tertiary">{notice}</p> : null}
              <p className="text-xs text-tertiary">{t('s6e.mail.expiry')}</p>
            </li>
          ))}
        </ul>
      )}
    </Panel>
  )
}
