'use client'

/**
 * PlanSharePanel — the owner's half of plan sharing (spec 19.14, PLN-230 to PLN-237).
 *
 * The screen states the scope before anything exists: what goes out and what stays. A created link
 * is shown exactly once, because only its hash is stored, and the panel says that instead of
 * offering a "show link again" button that could not work. Withdrawing is one action on the row.
 *
 * Invites are a second visibility: the owner types a handle, confirms the name it belongs to, and
 * the panel shows the invite waiting until that account accepts. Nothing is granted by the invite
 * itself, and the share's own link stays closed to everyone else.
 */
import React, { useState } from 'react'
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query'
import { apiGet, apiSend } from '@/lib/transport'
import { Badge, Button, Callout, Panel, TextField } from '@/ui'
import { useAppTranslator } from '@/lib/use-app-translator'
import { trackEvent } from '@/lib/analytics'
import { useConfirm } from '@/components/ui/use-confirm'

type Mode = 'countdown' | 'plan'
type Visibility = 'link' | 'invite'

/** A checkbox row's hit box: 24px on a fine pointer, the coarse floor on a touch screen. */
const checkboxRowPad = 'py-0.5 [@media(pointer:coarse)]:min-h-11'

interface InviteFact {
  id: string
  handle: string
  state: string
  expiresAt: number
}

interface OwnerShare {
  shareId: string
  planId: string
  createdAt: number
  mode: Mode
  visibility: Visibility
  groupId: string | null
  active: boolean
  accepted: { handle: string; at: number }[]
  copies: number
  empty: boolean
  included: string[]
  excluded: string[]
  invites: InviteFact[]
}

interface ShareList {
  shares: OwnerShare[]
  planId: number | null
  handle: string
}

/**
 * A row is not a payload either. The card maps over `included`, `excluded`, `accepted` and `invites`
 * on each share, so a row that carries an id but not those lists would throw inside the map even
 * though the list itself passed the guard. A row the server did not describe is dropped rather than
 * given a card of its own: there is nothing to show about it.
 */
function isShareRow(share: OwnerShare | null | undefined): share is OwnerShare {
  return Boolean(
    share &&
    Array.isArray(share.included) &&
    Array.isArray(share.excluded) &&
    Array.isArray(share.accepted) &&
    Array.isArray(share.invites),
  )
}

interface CreatedShare {
  id: string
  token: string
  mode: Mode
  visibility: Visibility
  createdAt: number
}

export function PlanSharePanel({ locale }: { locale?: string | null }) {
  const { ask, confirmDialog } = useConfirm()
  const { t, dir } = useAppTranslator(locale ?? undefined)
  const qc = useQueryClient()
  const [mode, setMode] = useState<Mode>('plan')
  const [visibility, setVisibility] = useState<Visibility>('link')
  const [includeExamDate, setIncludeExamDate] = useState(false)
  const [includeTargets, setIncludeTargets] = useState(false)
  const [created, setCreated] = useState<CreatedShare | null>(null)
  const [copied, setCopied] = useState(false)
  const [handle, setHandle] = useState('')
  const [confirmed, setConfirmed] = useState(false)
  const [inviteShareId, setInviteShareId] = useState<string | null>(null)
  // A withdraw, invite or revoke that failed used to leave the panel exactly as it was, so a
  // share that did not go away still looked withdrawn. One sentence, above the panel.
  const [actionError, setActionError] = useState<string | null>(null)

  const { data, isError } = useQuery<ShareList>({
    queryKey: ['plan-shares'],
    queryFn: () => apiGet<ShareList>('/api/share/plan'),
    retry: false,
  })

  // A 200 is not a payload: the panel renders `data.shares`, so a body without that list (a proxy,
  // a partial deploy, a handler answering `{}`) is the load failure below, not a throw on
  // `data.shares.length`.
  const shapeFailed = data !== undefined && !Array.isArray(data?.shares)

  const refresh = () => {
    void qc.invalidateQueries({ queryKey: ['plan-shares'] })
  }

  const create = useMutation({
    mutationFn: () =>
      apiSend<CreatedShare>('/api/share/plan', 'POST', {
        planId: data?.planId,
        visibility,
        mode,
        includeExamDate,
        includeTargets,
        // Copying a shared plan into another account is off in this slice: there is no second plan
        // row to copy into, so the switch is not offered rather than offered and ignored.
        allowCopy: false,
      }),
    onSuccess: (share) => {
      // A plan share is a link, which is the only channel this panel makes.
      void trackEvent('share.created', '/share/plan', { channel: 'link' })
      setCreated(share)
      setCopied(false)
      refresh()
    },
    // The panel already has one place to say an action failed (withdraw and invite use it), so a
    // create that did not land says it there too rather than looking like a link that was made.
    onError: () => setActionError(t('planShare.action.failed')),
  })

  const withdraw = useMutation({
    mutationFn: (shareId: string) => apiSend('/api/share/plan/withdraw', 'POST', { shareId }),
    onMutate: () => setActionError(null),
    onSuccess: refresh,
    onError: () => setActionError(t('planShare.action.failed')),
  })

  const invite = useMutation({
    mutationFn: (input: { shareId: string; handle: string }) =>
      apiSend('/api/share/plan/invite', 'POST', {
        shareId: input.shareId,
        handle: input.handle,
        confirmedResolvedName: true,
      }),
    onMutate: () => setActionError(null),
    onSuccess: () => {
      setHandle('')
      setConfirmed(false)
      setInviteShareId(null)
      refresh()
    },
    onError: () => setActionError(t('planShare.action.failed')),
  })

  const revokeInvite = useMutation({
    mutationFn: (inviteId: string) => apiSend('/api/share/plan/invite', 'DELETE', { inviteId }),
    onMutate: () => setActionError(null),
    onSuccess: refresh,
    onError: () => setActionError(t('planShare.action.failed')),
  })

  if (isError || shapeFailed) {
    return (
      <Panel title={t('planShare.panel.title')}>
        <Callout tone="danger">{t('planShare.panel.loadFailed')}</Callout>
      </Panel>
    )
  }
  if (!data) return null

  // The rows this panel can actually render (see `isShareRow`).
  const shares = data.shares.filter(isShareRow)

  const linkFor = (token: string) =>
    typeof window === 'undefined' ? '' : `${window.location.origin}/share/plan/${token}`

  const copy = async (token: string) => {
    try {
      await navigator.clipboard.writeText(linkFor(token))
      setCopied(true)
    } catch {
      // Clipboard blocked: the link is still on screen and selectable.
      setCopied(false)
    }
  }

  return (
    <div dir={dir} className="space-y-4">
      {actionError !== null && <Callout tone="danger">{actionError}</Callout>}
      <Panel title={t('planShare.panel.title')} description={t('planShare.panel.subtitle')}>
        {data.planId === null ? (
          <Callout tone="warning">{t('planShare.panel.noPlan')}</Callout>
        ) : (
          <div className="space-y-3">
            <fieldset className="space-y-1.5">
              <legend className="label">{t('planShare.panel.mode')}</legend>
              {(['plan', 'countdown'] as const).map((value) => (
                <label
                  key={value}
                  className="flex items-start gap-2 py-0.5 [@media(pointer:coarse)]:min-h-11 text-sm"
                >
                  <input
                    type="radio"
                    name="plan-share-mode"
                    value={value}
                    checked={mode === value}
                    onChange={() => setMode(value)}
                    className="mt-1"
                  />
                  <span>{t(`planShare.panel.mode.${value}`)}</span>
                </label>
              ))}
            </fieldset>

            <div className="space-y-1.5">
              <label className="flex items-start gap-2 py-0.5 [@media(pointer:coarse)]:min-h-11 text-sm">
                <input
                  type="checkbox"
                  checked={includeExamDate}
                  onChange={(e) => setIncludeExamDate(e.target.checked)}
                  className="mt-1"
                />
                <span>{t('planShare.panel.includeExamDate')}</span>
              </label>
              <label
                className={
                  mode === 'countdown'
                    ? 'flex items-start gap-2 text-sm opacity-60'
                    : `flex items-start gap-2 text-sm ${checkboxRowPad}`
                }
              >
                <input
                  type="checkbox"
                  checked={includeTargets}
                  disabled={mode === 'countdown'}
                  onChange={(e) => setIncludeTargets(e.target.checked)}
                  className="mt-1"
                />
                <span>{t('planShare.panel.includeTargets')}</span>
              </label>
            </div>

            <fieldset className="space-y-1.5">
              <legend className="label">{t('planShare.panel.visibility')}</legend>
              {(['link', 'invite'] as const).map((value) => (
                <label
                  key={value}
                  className="flex items-start gap-2 py-0.5 [@media(pointer:coarse)]:min-h-11 text-sm"
                >
                  <input
                    type="radio"
                    name="plan-share-visibility"
                    value={value}
                    checked={visibility === value}
                    onChange={() => setVisibility(value)}
                    className="mt-1"
                  />
                  <span>{t(`planShare.panel.visibility.${value}`)}</span>
                </label>
              ))}
            </fieldset>

            <Button onClick={() => create.mutate()} loading={create.isPending}>
              {create.isPending ? t('planShare.panel.creating') : t('planShare.panel.create')}
            </Button>
            {create.isError ? <Callout tone="danger">{t('planShare.panel.error')}</Callout> : null}

            {created ? (
              <div data-testid="plan-share-created">
                <Callout tone="info">
                  <p>{t('planShare.panel.linkOnce')}</p>
                  <div className="mt-2 flex flex-wrap items-center gap-2">
                    <input
                      readOnly
                      value={linkFor(created.token)}
                      dir="ltr"
                      aria-label={t('planShare.panel.copy')}
                      className="input min-w-0 flex-1 text-xs"
                      onFocus={(e) => e.currentTarget.select()}
                    />
                    <Button variant="secondary" size="sm" onClick={() => void copy(created.token)}>
                      {copied ? t('planShare.panel.copied') : t('planShare.panel.copy')}
                    </Button>
                  </div>
                </Callout>
              </div>
            ) : null}
          </div>
        )}
      </Panel>

      {shares.length > 0 ? (
        <Panel title={t('planShare.panel.included')}>
          <ul className="space-y-3">
            {shares.map((share) => (
              <li key={share.shareId} className="space-y-1.5 border-t border-neutral-500/20 pt-3">
                <div className="flex flex-wrap items-center gap-2">
                  <Badge tone={share.active ? 'success' : 'neutral'}>
                    {share.active ? t('planShare.panel.active') : t('planShare.panel.withdrawn')}
                  </Badge>
                  <span className="text-sm">{t(`planShare.panel.mode.${share.mode}`)}</span>
                  <span className="text-xs text-tertiary">
                    {t(`planShare.panel.visibility.${share.visibility}`)}
                  </span>
                </div>

                <div className="flex flex-wrap gap-1.5">
                  {share.included.map((field) => (
                    <Badge key={`in-${field}`} tone="accent">
                      {t(`planShare.field.${field}`)}
                    </Badge>
                  ))}
                  {share.excluded.map((field) => (
                    <Badge key={`out-${field}`} tone="neutral">
                      {t(`planShare.field.${field}`)}
                    </Badge>
                  ))}
                </div>

                {share.empty ? (
                  <p className="text-xs text-tertiary">{t('planShare.panel.empty')}</p>
                ) : (
                  <p className="text-xs text-secondary">
                    {share.accepted.length > 0
                      ? `${t('planShare.panel.accepted')}: ${share.accepted
                          .map((a) => a.handle)
                          .join(', ')}`
                      : ''}
                    {share.copies > 0 ? ` · ${t('planShare.panel.copies')}: ${share.copies}` : ''}
                  </p>
                )}
                <p className="text-xs text-tertiary">{t('planShare.panel.notRecorded')}</p>

                {share.invites.length > 0 ? (
                  <ul className="space-y-1">
                    {share.invites.map((invite) => (
                      <li key={invite.id} className="flex flex-wrap items-center gap-2 text-xs">
                        <span dir="auto">{invite.handle}</span>
                        <span className="text-tertiary">
                          {invite.state === 'accepted'
                            ? t('planShare.panel.inviteAccepted')
                            : t('planShare.panel.inviteWaiting')}
                        </span>
                        {invite.state === 'pending' ? (
                          <Button
                            variant="ghost"
                            size="sm"
                            onClick={() => {
                              void ask({
                                title: t('destructive.share.invite.title'),
                                confirmLabel: t('destructive.confirm.revoke'),
                                cancelLabel: t('destructive.confirm.cancel'),
                                destructive: true,
                              }).then((ok) => {
                                if (ok) revokeInvite.mutate(invite.id)
                              })
                            }}
                          >
                            {t('planShare.panel.inviteRevoke')}
                          </Button>
                        ) : null}
                      </li>
                    ))}
                  </ul>
                ) : null}

                {share.visibility === 'invite' && share.active ? (
                  inviteShareId === share.shareId ? (
                    <div className="space-y-2">
                      <TextField
                        label={t('planShare.panel.handle')}
                        hint={t('planShare.panel.handleHint')}
                        value={handle}
                        onChange={(e) => setHandle(e.target.value)}
                        dir="auto"
                      />
                      <label className="flex items-start gap-2 py-0.5 [@media(pointer:coarse)]:min-h-11 text-xs">
                        <input
                          type="checkbox"
                          checked={confirmed}
                          onChange={(e) => setConfirmed(e.target.checked)}
                          className="mt-0.5"
                        />
                        <span>{t('planShare.panel.inviteConfirm')}</span>
                      </label>
                      <Button
                        variant="secondary"
                        size="sm"
                        disabled={handle.trim() === '' || !confirmed}
                        loading={invite.isPending}
                        onClick={() => invite.mutate({ shareId: share.shareId, handle })}
                      >
                        {t('planShare.panel.inviteCreate')}
                      </Button>
                    </div>
                  ) : (
                    <Button
                      variant="ghost"
                      size="sm"
                      onClick={() => {
                        setInviteShareId(share.shareId)
                        setHandle('')
                        setConfirmed(false)
                      }}
                    >
                      {t('planShare.panel.invite')}
                    </Button>
                  )
                ) : null}

                {share.active ? (
                  <Button
                    variant="danger"
                    size="sm"
                    loading={withdraw.isPending && withdraw.variables === share.shareId}
                    onClick={() => withdraw.mutate(share.shareId)}
                  >
                    {t('planShare.panel.withdraw')}
                  </Button>
                ) : null}
              </li>
            ))}
          </ul>
        </Panel>
      ) : null}
      {confirmDialog}
    </div>
  )
}
