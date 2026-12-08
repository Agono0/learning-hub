'use client'

/**
 * Invitations on `/workspace-members` (#3373): who is invited, and the four things a person can do
 * about it - create, resend, revoke, extend - against `/api/workspaces/invites` and its three
 * sibling routes.
 *
 * ## Why this is a second surface and not the admin mail panel
 *
 * `components/admin/InviteMailPanel.tsx` answers a different question about the same row: did the
 * mail arrive, and what does the mail system say about it. This panel answers who is invited and
 * what can be done about it. They are driven by different state (`/api/admin/invite-mail` reports
 * delivery, this one reports the invite), and one surface answering both would have to show mail
 * state beside invite state and be wrong whenever one of them lagged.
 *
 * ## The token
 *
 * `POST /api/workspaces/invites` returns the accept token ONCE and persists only its hash
 * (`handlers/workspaces/invites/route.ts:34-56`). So the link is shown once, with a copy button and
 * a sentence saying it cannot be shown again. A create that discards the token creates an invite
 * nobody can accept, and a UI that hides the link to keep the page tidy is a UI that produces dead
 * invites. One chance to copy, named as one chance, is the honest interface for a value that exists
 * once.
 *
 * ## Who the caller is
 *
 * Every write names the caller's own member id, and the handler checks that claim against the member
 * row (`assertMemberClaim`). The id therefore comes from the server (`selfMemberId` from
 * `/api/workspace/principals`), never from anything the client could set.
 */
import { useCallback, useEffect, useState } from 'react'
import { Button, Callout, Panel, Skeleton } from '@/ui'
import type { BuiltinRole } from '@learning-hub/core/workspace'
import { apiGet, apiSend } from '@/lib/transport'
import {
  EXPIRY_DAYS_DEFAULT,
  EXPIRY_DAYS_MAX,
  acceptLink,
  canExtend,
  inviteCreateBody,
  seatsFree,
  type CreatedInvite,
  type InviteList,
} from '@/lib/workspace-invites'

type T = (key: string, params?: Record<string, string | number>) => string

export function WorkspaceInvitesPanel({
  workspaceId,
  selfMemberId,
  offered,
  used,
  seatCap,
  t,
  onChanged,
}: {
  workspaceId: string
  selfMemberId: string | null
  offered: readonly BuiltinRole[]
  used: number
  seatCap: number | null
  t: T
  /** Lets the members list reload its seat count after an invite is created or revoked. */
  onChanged?: () => void
}) {
  const [list, setList] = useState<InviteList | null>(null)
  const [failed, setFailed] = useState(false)
  const [email, setEmail] = useState('')
  const [role, setRole] = useState<string>(offered[0] ?? '')
  const [expiryDays, setExpiryDays] = useState(EXPIRY_DAYS_DEFAULT)
  const [busy, setBusy] = useState<string | null>(null)
  const [notice, setNotice] = useState<string | null>(null)
  const [created, setCreated] = useState<CreatedInvite | null>(null)
  const [copied, setCopied] = useState(false)

  const load = useCallback(async () => {
    if (!workspaceId || !selfMemberId) return
    try {
      const body = await apiGet<InviteList>('/api/workspaces/invites', {
        workspaceId,
        viewerId: selfMemberId,
      })
      setList({ pending: body.pending ?? [], expired: body.expired ?? [] })
      setFailed(false)
    } catch {
      setFailed(true)
    }
  }, [workspaceId, selfMemberId])

  useEffect(() => {
    setCreated(null)
    setCopied(false)
    void load()
  }, [load])

  // The role select follows the actor's ceiling: an invite carries the role acceptance will write,
  // and `createInvite` refuses a role the inviter cannot grant. Offering it here would be an option
  // that exists only to be refused.
  useEffect(() => {
    if (!offered.includes(role as BuiltinRole)) setRole(offered[0] ?? '')
  }, [offered, role])

  const pending = list?.pending ?? []
  const free = seatsFree({ used, pending: pending.length, cap: seatCap })

  const create = useCallback(async () => {
    if (!selfMemberId) return
    setBusy('create')
    setNotice(null)
    try {
      const made = await apiSend<CreatedInvite>(
        '/api/workspaces/invites',
        'POST',
        inviteCreateBody({ workspaceId, selfMemberId, email, role, expiryDays }),
      )
      setCreated(made)
      setCopied(false)
      setEmail('')
      await load()
      onChanged?.()
    } catch {
      setNotice(t('principals.invite.failed'))
    } finally {
      setBusy(null)
    }
  }, [selfMemberId, workspaceId, email, role, expiryDays, load, onChanged, t])

  const act = useCallback(
    async (path: string, inviteId: string) => {
      if (!selfMemberId) return
      setBusy(inviteId)
      setNotice(null)
      try {
        await apiSend(path, 'POST', { workspaceId, actorId: selfMemberId, inviteId })
        await load()
        onChanged?.()
      } catch {
        setNotice(t('principals.invite.actionFailed'))
      } finally {
        setBusy(null)
      }
    },
    [selfMemberId, workspaceId, load, onChanged, t],
  )

  const copy = useCallback(async (token: string) => {
    try {
      await navigator.clipboard.writeText(acceptLink(token))
      setCopied(true)
    } catch {
      // No clipboard permission: the link is still on screen to select by hand.
      setCopied(false)
    }
  }, [])

  const now = Date.now()

  return (
    <Panel
      title={t('principals.invite.title')}
      description={t('principals.invite.body')}
      data-testid="workspace-invites"
    >
      <div className="grid gap-4">
        {created ? (
          <Callout tone="info">
            <p className="text-sm">{t('principals.invite.link.once')}</p>
            <p dir="ltr" className="break-all text-sm" data-testid="invite-link">
              {acceptLink(created.token)}
            </p>
            <div className="flex flex-wrap gap-2">
              <Button variant="secondary" onClick={() => void copy(created.token)}>
                {copied ? t('principals.invite.link.copied') : t('principals.invite.link.copy')}
              </Button>
              <Button variant="ghost" onClick={() => setCreated(null)}>
                {t('principals.invite.link.dismiss')}
              </Button>
            </div>
          </Callout>
        ) : null}

        {offered.length === 0 || !selfMemberId ? (
          <p className="text-sm text-secondary">{t('principals.invite.noCeiling')}</p>
        ) : (
          <div className="grid gap-2">
            <label className="grid gap-1 text-sm">
              <span>{t('principals.invite.email')}</span>
              <input
                type="email"
                dir="ltr"
                value={email}
                onChange={(event) => setEmail(event.target.value)}
                placeholder={t('principals.invite.email.placeholder')}
              />
            </label>
            <label className="grid gap-1 text-sm">
              <span>{t('principals.invite.role')}</span>
              <select value={role} onChange={(event) => setRole(event.target.value)}>
                {offered.map((option) => (
                  <option key={option} value={option}>
                    {option}
                  </option>
                ))}
              </select>
            </label>
            <label className="grid gap-1 text-sm">
              <span>{t('principals.invite.expiry')}</span>
              <input
                type="number"
                min={1}
                max={EXPIRY_DAYS_MAX}
                value={expiryDays}
                onChange={(event) => setExpiryDays(Number(event.target.value))}
              />
              <span className="text-xs text-tertiary">{t('principals.invite.expiry.help')}</span>
            </label>
            {free === false ? (
              <p className="text-sm text-secondary">{t('principals.invite.seatsFull')}</p>
            ) : null}
            <div>
              <Button
                disabled={busy === 'create' || email.trim() === '' || free === false}
                onClick={() => void create()}
              >
                {busy === 'create' ? t('principals.invite.creating') : t('principals.invite.create')}
              </Button>
            </div>
          </div>
        )}

        {notice ? <Callout tone="warning">{notice}</Callout> : null}

        {!selfMemberId ? null : failed ? (
          <div className="grid gap-2">
            <Callout tone="warning">{t('principals.invite.readFailed')}</Callout>
            <Button variant="secondary" onClick={() => void load()}>
              {t('principals.retry')}
            </Button>
          </div>
        ) : list === null ? (
          <Skeleton className="h-16" />
        ) : pending.length === 0 && list.expired.length === 0 ? (
          <p className="text-sm text-secondary">{t('principals.invite.none')}</p>
        ) : (
          <ul className="grid gap-2">
            {[...pending, ...list.expired].map((row) => {
              const expired = !canExtend(row, now)
              return (
                <li
                  key={row.id}
                  data-invite-id={row.id}
                  data-invite-state={expired ? 'expired' : 'pending'}
                  className="grid gap-1 rounded-lg border p-3"
                >
                  <span dir="ltr" className="text-sm">
                    {row.email}
                  </span>
                  <span className="text-xs text-secondary">
                    {t('principals.invite.row.line', { role: row.role, at: row.expiresAt })}
                  </span>
                  <div className="flex flex-wrap gap-2">
                    <Button
                      variant="ghost"
                      disabled={busy === row.id}
                      onClick={() => void act('/api/workspaces/invites/resend', row.id)}
                    >
                      {t('principals.invite.row.resend')}
                    </Button>
                    <Button
                      variant="ghost"
                      disabled={busy === row.id || expired}
                      onClick={() => void act('/api/workspaces/invites/extend', row.id)}
                    >
                      {t('principals.invite.row.extend')}
                    </Button>
                    <Button
                      variant="ghost"
                      disabled={busy === row.id}
                      onClick={() => void act('/api/workspaces/invites/revoke', row.id)}
                    >
                      {t('principals.invite.row.revoke')}
                    </Button>
                  </div>
                </li>
              )
            })}
          </ul>
        )}
      </div>
    </Panel>
  )
}
