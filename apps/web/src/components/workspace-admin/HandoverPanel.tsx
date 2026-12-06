'use client'

/**
 * Handover (WHO-001 to WHO-003, spec 15.21), on `/workspace-admin`.
 *
 * What a leaving person still holds, named before they leave so nothing quietly dies with their
 * account. The rules are core's (`handoverCheck`, `resolveHandoverItem`, `handoverProgress`); this
 * panel reads the sources it can read, states which ones it cannot, and runs the rule before it
 * writes.
 *
 * One source is read here and named on the screen: pending invites (from the member list).
 * Automations, API keys, webhooks and the billing contact are not read by this screen yet, and are
 * said to be unread rather than shown as empty. Whether routes exist to read them is a follow-up.
 */
import { useCallback, useEffect, useMemo, useState } from 'react'
import { LogOut } from 'lucide-react'
import {
  handoverCheck,
  handoverProgress,
  resolveHandoverItem,
  type HandoverAction,
  type HandoverState,
} from '@learning-hub/core/workspace/handover'
import { Badge, Button, Callout, Panel, SelectField, Skeleton } from '@/ui'
import { apiGet, apiSend } from '@/lib/transport'
import type { PanelProps } from './WorkspaceAdminConsole'
import { writeFailureText } from '@/lib/write-failure'
import './workspace-admin-lane-catalogs'

interface TokenRow {
  id?: string
  label?: string
  name?: string
  creatorId?: string
  actorId?: string
  lastUsedAt?: string | null
}

interface HandoverValue {
  leavingMemberId: string | null
  resolved: HandoverState['resolved']
}

interface SettingsResponse {
  values?: Array<{ key: string; value: unknown }>
}

const today = () => new Date().toISOString().slice(0, 10)

export function HandoverPanel({ workspaceId, members, selfMemberId, t }: PanelProps) {
  const [value, setValue] = useState<HandoverValue>({ leavingMemberId: null, resolved: {} })
  const [loaded, setLoaded] = useState(false)
  const [failed, setFailed] = useState(false)
  const [refusal, setRefusal] = useState<string | null>(null)
  const [offerInvite, setOfferInvite] = useState(false)

  const leavingId = value.leavingMemberId

  const load = useCallback(async () => {
    try {
      const payload = await apiGet<SettingsResponse>('/api/admin/settings', { workspaceId })
      const stored = (payload.values ?? []).find((row) => row.key === 'workspace.handover')
        ?.value as HandoverValue | undefined
      setValue({
        leavingMemberId: stored?.leavingMemberId ?? null,
        resolved: stored?.resolved ?? {},
      })
      setFailed(false)
    } catch {
      setFailed(true)
    } finally {
      setLoaded(true)
    }
  }, [workspaceId, selfMemberId])

  useEffect(() => {
    void load()
  }, [load])

  const save = async (next: HandoverValue) => {
    try {
      await apiSend<unknown>('/api/admin/settings', 'PATCH', {
        workspaceId,
        key: 'workspace.handover',
        value: next,
      })
      setValue(next)
      setRefusal(null)
    } catch (error) {
      setRefusal(writeFailureText(error, 'failure.what.change'))
    }
  }

  const check = useMemo(() => {
    if (!leavingId) return null
    const leaving = members.find((member) => member.id === leavingId) ?? null
    return handoverCheck({
      leavingMemberId: leavingId,
      automations: [],
      apiKeys: [],
      webhooks: [],
      billingContactId: null,
      pendingInvites: leaving?.pendingInvite
        ? [
            {
              id: leaving.pendingInvite.id,
              address: leaving.pendingInvite.email,
              sentOn: leaving.pendingInvite.invitedAt.slice(0, 10),
            },
          ]
        : [],
      todayIso: today(),
    })
  }, [leavingId, members])

  if (!loaded) return <Skeleton className="h-32 w-full" />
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

  const state: HandoverState = { resolved: value.resolved }
  const progress = check ? handoverProgress(check.items, state) : null
  const eligible = members.filter((member) => member.id !== leavingId).map((member) => member.id)

  const resolve = async (itemId: string, action: HandoverAction) => {
    const decision = resolveHandoverItem({
      state,
      itemId,
      action,
      byMemberId: selfMemberId ?? '',
      at: new Date().toISOString(),
      eligibleMembers: eligible,
    })
    if (!decision.ok) {
      setRefusal(decision.reason)
      setOfferInvite(decision.offerInvite)
      return
    }
    setOfferInvite(false)
    await save({ ...value, resolved: decision.state.resolved })
  }

  return (
    <div className="space-y-4">
      {refusal ? <Callout tone="warning">{refusal}</Callout> : null}
      {offerInvite ? <Callout tone="accent">{t('c8.ho.offerInvite')}</Callout> : null}

      <Panel title={t('c8.ho.title')}>
        <p className="text-sm text-tertiary">{t('c8.ho.body')}</p>
        <SelectField
          label={t('c8.ho.pick')}
          value={leavingId ?? ''}
          onChange={(event) =>
            void save({ leavingMemberId: event.target.value || null, resolved: {} })
          }
        >
          <option value="">—</option>
          {members.map((member) => (
            <option key={member.id} value={member.id}>
              {member.displayName}
            </option>
          ))}
        </SelectField>
        <p className="text-xs text-tertiary">{t('c8.ho.sources')}</p>
      </Panel>

      {leavingId === null ? (
        <p className="text-sm">{t('c8.ho.none')}</p>
      ) : check === null || check.items.length === 0 ? (
        <p className="text-sm">{t('c8.ho.empty')}</p>
      ) : (
        <Panel
          title={t('c8.ho.title')}
          actions={
            <Badge tone={progress?.canTransfer ? 'success' : 'warning'}>
              {progress?.canTransfer ? t('c8.ho.canTransfer') : t('c8.ho.blocking')}
            </Badge>
          }
        >
          <ul className="space-y-3">
            {check.items.map((item) => {
              const done = state.resolved[item.id]
              return (
                <li key={item.id} className="space-y-1 border-b border-[var(--border)] pb-2">
                  <div className="flex flex-wrap items-baseline justify-between gap-2">
                    <span className="font-medium" dir="auto">
                      {item.name}
                    </span>
                    <Badge tone={item.blocking ? 'danger' : 'neutral'}>
                      {item.blocking ? t('c8.ho.blocking') : t('c8.ho.advisory')}
                    </Badge>
                  </div>
                  <p className="text-sm text-tertiary">{item.detail}</p>
                  {done ? (
                    <p className="text-xs text-tertiary">
                      {t('c8.ho.resolved', {
                        name:
                          members.find((member) => member.id === done.byMemberId)?.displayName ??
                          done.byMemberId,
                        date: done.at.slice(0, 10),
                      })}
                    </p>
                  ) : (
                    <Button variant="ghost" onClick={() => void resolve(item.id, item.action)}>
                      <LogOut className="h-4 w-4" aria-hidden />
                      {t('c8.ho.resolve')}
                    </Button>
                  )}
                </li>
              )
            })}
          </ul>
        </Panel>
      )}
    </div>
  )
}
