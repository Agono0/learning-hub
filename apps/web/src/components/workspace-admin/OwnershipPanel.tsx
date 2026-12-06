'use client'

/**
 * Ownership transfer (ADX-004). One atomic action on the server: the new owner is promoted and the
 * old one demoted in the same transaction, and the post-state is verified there, so a failure
 * leaves the old owner in place. What this panel adds is the refusal in words before the request:
 * a single-member workspace cannot transfer, ownership cannot land on an invited or suspended
 * member, and the old owner must pick the role they keep. The last owner's "leave" is refused with
 * a pointer here rather than a dead button.
 */
import { useMemo, useState } from 'react'
import { Crown } from 'lucide-react'
import { refuseOwnerLeave } from '@learning-hub/core/workspace'
import { Button, Callout, Panel, SelectField } from '@/ui'
import { apiSend } from '@/lib/transport'
import type { PanelProps } from './WorkspaceAdminConsole'
import {
  activeMembers,
  asMember,
  memberName,
  ownershipProblem,
  successorRoleChoices,
} from '@/lib/workspace-admin-controller'
import './workspace-admin-lane-catalogs'
import { writeFailureText } from '@/lib/write-failure'

export function OwnershipPanel({ workspaceId, members, selfMemberId, t, reload }: PanelProps) {
  const self = members.find((m) => m.id === selfMemberId) ?? null
  const owners = members.filter((m) => m.role === 'owner' && m.state === 'active')
  const active = useMemo(() => activeMembers(members), [members])
  const candidates = active.filter((m) => m.id !== selfMemberId)

  const [targetId, setTargetId] = useState('')
  const [keepRole, setKeepRole] = useState<string>('admin')
  const [busy, setBusy] = useState(false)
  const [serverError, setServerError] = useState<string | null>(null)
  const [saved, setSaved] = useState<string | null>(null)

  const target = candidates.find((m) => m.id === targetId) ?? null
  const problem =
    self && target
      ? ownershipProblem({
          actor: self,
          target,
          oldOwnerNewRole: keepRole,
          activeMemberCount: active.length,
        })
      : self
        ? t('l7.admin.ownership.chooseTarget')
        : null
  const leaveRefusal = self ? refuseOwnerLeave(asMember(self), owners.length) : null

  const transfer = async () => {
    if (!self || !target || problem) return
    setBusy(true)
    setServerError(null)
    setSaved(null)
    try {
      await apiSend('/api/admin/ownership/transfer', 'POST', {
        workspaceId,
        actorId: self.id,
        newOwnerId: target.id,
        oldOwnerNewRole: keepRole,
      })
      setSaved(t('l7.admin.ownership.saved', { name: memberName(target) }))
      setTargetId('')
      reload()
    } catch (error) {
      setServerError(writeFailureText(error, 'failure.what.change'))
    } finally {
      setBusy(false)
    }
  }

  if (!self) return <Callout tone="warning">{t('l7.admin.members.noSeat')}</Callout>

  return (
    <div className="space-y-4">
      {saved && <Callout tone="success">{saved}</Callout>}
      {serverError && <Callout tone="danger">{serverError}</Callout>}

      <Panel title={t('l7.admin.ownership.title')}>
        <div className="space-y-3">
          <p className="text-sm text-secondary">{t('l7.admin.ownership.body')}</p>
          <p className="text-sm">
            {t('l7.admin.ownership.current', {
              names: owners.map((m) => memberName(m)).join(', ') || t('l7.admin.ownership.none'),
            })}
          </p>
          {self.role !== 'owner' ? (
            <Callout tone="warning">{t('l7.admin.ownership.ownerOnly')}</Callout>
          ) : (
            <div className="grid gap-3 sm:grid-cols-2">
              <SelectField
                label={t('l7.admin.ownership.target')}
                value={targetId}
                onChange={(e) => setTargetId(e.target.value)}
              >
                <option value="">{t('l7.admin.ownership.chooseTarget')}</option>
                {candidates.map((m) => (
                  <option key={m.id} value={m.id}>
                    {memberName(m)}
                  </option>
                ))}
              </SelectField>
              <SelectField
                label={t('l7.admin.ownership.keepRole')}
                value={keepRole}
                onChange={(e) => setKeepRole(e.target.value)}
              >
                {successorRoleChoices().map((role) => (
                  <option key={role} value={role}>
                    {role}
                  </option>
                ))}
              </SelectField>
            </div>
          )}
          {self.role === 'owner' && target && problem && (
            <Callout tone="warning">{problem}</Callout>
          )}
          <div className="flex flex-wrap items-center gap-2">
            <Button
              disabled={self.role !== 'owner' || !target || !!problem || busy}
              onClick={() => void transfer()}
            >
              <Crown className="h-4 w-4" />
              {t('l7.admin.ownership.confirm')}
            </Button>
            <span className="text-xs text-tertiary">{t('l7.admin.ownership.atomic')}</span>
          </div>
        </div>
      </Panel>

      <Panel title={t('l7.admin.ownership.leave.title')}>
        <p className="text-sm text-secondary">
          {leaveRefusal ?? t('l7.admin.ownership.leave.free')}
        </p>
      </Panel>
    </div>
  )
}
