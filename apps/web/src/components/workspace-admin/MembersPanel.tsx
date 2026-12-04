'use client'

/**
 * Members (ADX-001, ADX-003, PRM-107). The list states each member's role, state, last activity
 * DATE (never presence) and whether they count as a seat. Two actions live here:
 *
 * - a role change, offering only the roles this actor may grant. The grant ceiling is the reason
 *   the list of choices is short, so the panel says which role was too high rather than showing a
 *   select full of options the server would refuse.
 * - a removal, which always names what happens to the member's private pages. There is no
 *   preselected branch: the confirm button stays disabled until a person picks one, and a
 *   transfer also needs the recipient who takes the pages.
 * - an end date (MXP-001): the day access lapses on its own. The control runs core's decision
 *   before it offers the button, so the reason a date cannot be set is on screen instead of
 *   arriving as a refusal; after a write the panel states the date and the day both sides hear
 *   about it, which is the line the audit log carries too.
 */
import { useMemo, useState } from 'react'
import { CalendarClock, UserMinus, UserCog } from 'lucide-react'
import type { MemberListEntry, RemovalBranch } from '@learning-hub/core/workspace'
import { REMOVAL_RESTORE_DAYS } from '@learning-hub/core/workspace'
import { Badge, Button, Callout, EmptyState, Panel, SelectField, Sheet, TextField } from '@/ui'
import { apiSend, HubApiError } from '@/lib/transport'
import type { PanelProps } from './WorkspaceAdminConsole'
import {
  END_DATE_WARNING_DAYS_SHOWN,
  endDateProblem,
  endDateWarnOn,
  memberName,
  memberStateLabelKey,
  removalBranches,
  removalProblem,
  roleChangeProblem,
  roleChoices,
  transferRecipients,
} from '@/lib/workspace-admin-controller'
import './workspace-admin-lane-catalogs'

export function MembersPanel({ workspaceId, members, selfMemberId, t, reload }: PanelProps) {
  const self = members.find((m) => m.id === selfMemberId) ?? null
  const owners = members.filter((m) => m.role === 'owner' && m.state === 'active').length
  const choices = useMemo(() => roleChoices(self?.role ?? null), [self?.role])

  const [pendingRole, setPendingRole] = useState<Record<string, string>>({})
  const [busy, setBusy] = useState<string | null>(null)
  const [serverError, setServerError] = useState<string | null>(null)
  const [saved, setSaved] = useState<string | null>(null)

  const [endDates, setEndDates] = useState<Record<string, string>>({})
  const [savedEndDate, setSavedEndDate] = useState<{
    name: string
    date: string
    warnOn: string
  } | null>(null)
  // The day the panel decides on. A date control is a calendar day, not an instant, so the
  // comparison is done in the same shape core uses.
  const today = useMemo(() => new Date().toISOString().slice(0, 10), [])

  const [removing, setRemoving] = useState<MemberListEntry | null>(null)
  const [branch, setBranch] = useState<RemovalBranch | null>(null)
  const [recipientId, setRecipientId] = useState('')

  const closeRemoval = () => {
    setRemoving(null)
    setBranch(null)
    setRecipientId('')
    setServerError(null)
  }

  const changeRole = async (target: MemberListEntry, newRole: string) => {
    if (!self) return
    setBusy(target.id)
    setServerError(null)
    setSaved(null)
    try {
      await apiSend('/api/admin/members/role', 'POST', {
        workspaceId,
        actorId: self.id,
        memberId: target.id,
        newRole,
      })
      setSaved(t('l7.admin.members.role.saved', { name: memberName(target), role: newRole }))
      setPendingRole((cur) => {
        const next = { ...cur }
        delete next[target.id]
        return next
      })
      reload()
    } catch (error) {
      setServerError(error instanceof HubApiError ? error.message : t('l7.admin.common.error'))
    } finally {
      setBusy(null)
    }
  }

  const setEndDate = async (target: MemberListEntry) => {
    if (!self) return
    const next = endDates[target.id]
    if (!next) return
    setBusy(target.id)
    setServerError(null)
    setSaved(null)
    setSavedEndDate(null)
    try {
      await apiSend('/api/admin/members', 'PATCH', {
        workspaceId,
        actorId: self.id,
        memberId: target.id,
        endsAt: next,
      })
      setSavedEndDate({ name: memberName(target), date: next, warnOn: endDateWarnOn(next, today) })
      setEndDates((cur) => {
        const rest = { ...cur }
        delete rest[target.id]
        return rest
      })
      reload()
    } catch (error) {
      setServerError(error instanceof HubApiError ? error.message : t('l7.admin.common.error'))
    } finally {
      setBusy(null)
    }
  }

  const confirmRemoval = async () => {
    if (!self || !removing || !branch) return
    setBusy(removing.id)
    setServerError(null)
    try {
      await apiSend('/api/admin/members/remove', 'POST', {
        workspaceId,
        actorId: self.id,
        memberId: removing.id,
        branch,
        transferRecipientId: branch === 'transfer' ? recipientId : undefined,
      })
      setSaved(t('l7.admin.members.remove.saved', { name: memberName(removing) }))
      closeRemoval()
      reload()
    } catch (error) {
      setServerError(error instanceof HubApiError ? error.message : t('l7.admin.common.error'))
    } finally {
      setBusy(null)
    }
  }

  if (!self) {
    return <Callout tone="warning">{t('l7.admin.members.noSeat')}</Callout>
  }

  const removalCheck = removing
    ? removalProblem({
        actor: self,
        target: removing,
        branch,
        recipientId: branch === 'transfer' ? recipientId || null : null,
        owners,
        members,
      })
    : null

  return (
    <div className="space-y-4">
      {saved && <Callout tone="success">{saved}</Callout>}
      {savedEndDate && (
        <Callout tone="success">
          {t('l7.admin.members.endDate.saved', {
            name: savedEndDate.name,
            date: savedEndDate.date,
          })}{' '}
          {t('l7.admin.members.endDate.warn', {
            date: savedEndDate.warnOn,
            days: END_DATE_WARNING_DAYS_SHOWN,
          })}
        </Callout>
      )}
      {serverError && <Callout tone="danger">{serverError}</Callout>}

      <Panel title={t('l7.admin.members.title')} actions={<Badge>{members.length}</Badge>}>
        {members.length === 0 ? (
          <EmptyState title={t('l7.admin.members.empty.title')}>
            {t('l7.admin.members.empty.body')}
          </EmptyState>
        ) : (
          <ul className="divide-y divide-subtle">
            {members.map((member) => {
              const chosen = pendingRole[member.id] ?? member.role
              const problem =
                chosen === member.role
                  ? null
                  : roleChangeProblem({ actor: self, target: member, newRole: chosen, owners })
              const endDateCheck = endDates[member.id]
                ? endDateProblem({
                    actor: self,
                    target: member,
                    next: endDates[member.id],
                    owners,
                    today,
                  })
                : null
              const options: string[] = (choices as string[]).includes(member.role)
                ? (choices as string[])
                : [member.role, ...choices]
              return (
                <li key={member.id} className="space-y-2 py-3">
                  <div className="flex flex-wrap items-center gap-2">
                    <span className="text-sm font-medium">{memberName(member)}</span>
                    {member.id === self.id && <Badge>{t('l7.admin.members.you')}</Badge>}
                    <Badge>{t(memberStateLabelKey(member.state))}</Badge>
                    {member.countsAsSeat && <Badge>{t('l7.admin.members.seat')}</Badge>}
                    <span className="text-xs text-tertiary">
                      {member.lastActivityDate
                        ? t('l7.admin.members.lastActive', { date: member.lastActivityDate })
                        : t('l7.admin.members.neverActive')}
                    </span>
                  </div>
                  <div className="flex flex-wrap items-end gap-2">
                    <SelectField
                      label={t('l7.admin.members.role.label')}
                      value={chosen}
                      disabled={member.id === self.id}
                      onChange={(e) =>
                        setPendingRole((cur) => ({ ...cur, [member.id]: e.target.value }))
                      }
                    >
                      {options.map((role) => (
                        <option key={role} value={role}>
                          {role}
                        </option>
                      ))}
                    </SelectField>
                    <Button
                      size="sm"
                      variant="secondary"
                      disabled={
                        member.id === self.id ||
                        chosen === member.role ||
                        !!problem ||
                        busy !== null
                      }
                      onClick={() => void changeRole(member, chosen)}
                    >
                      <UserCog className="h-4 w-4" />
                      {t('l7.admin.members.role.apply')}
                    </Button>
                    <Button
                      size="sm"
                      variant="ghost"
                      disabled={member.id === self.id}
                      onClick={() => {
                        setRemoving(member)
                        setBranch(null)
                        setRecipientId('')
                        setServerError(null)
                      }}
                    >
                      <UserMinus className="h-4 w-4" />
                      {t('l7.admin.members.remove.open')}
                    </Button>
                  </div>
                  <div className="flex flex-wrap items-end gap-2">
                    <TextField
                      type="date"
                      label={t('l7.admin.members.endDate.label')}
                      value={endDates[member.id] ?? member.endsAt ?? ''}
                      disabled={member.id === self.id}
                      onChange={(e) =>
                        setEndDates((cur) => ({ ...cur, [member.id]: e.target.value }))
                      }
                    />
                    <Button
                      size="sm"
                      variant="secondary"
                      disabled={
                        member.id === self.id ||
                        !endDates[member.id] ||
                        endDates[member.id] === (member.endsAt ?? '') ||
                        !!endDateCheck ||
                        busy !== null
                      }
                      onClick={() => void setEndDate(member)}
                    >
                      <CalendarClock className="h-4 w-4" />
                      {t('l7.admin.members.endDate.apply')}
                    </Button>
                    {member.endsAt && (
                      <Badge>{t('l7.admin.members.endDate.badge', { date: member.endsAt })}</Badge>
                    )}
                  </div>
                  {endDateCheck && <p className="text-xs text-warning">{endDateCheck}</p>}
                  {problem && <p className="text-xs text-warning">{problem}</p>}
                </li>
              )
            })}
          </ul>
        )}
      </Panel>

      <Sheet
        open={removing !== null}
        onClose={closeRemoval}
        title={t('l7.admin.members.remove.title', {
          name: removing ? memberName(removing) : '',
        })}
        footer={
          <div className="flex justify-end gap-2">
            <Button variant="ghost" onClick={closeRemoval}>
              {t('l7.admin.common.cancel')}
            </Button>
            <Button
              variant="danger"
              disabled={branch === null || !!removalCheck || busy !== null}
              onClick={() => void confirmRemoval()}
            >
              {t('l7.admin.members.remove.confirm')}
            </Button>
          </div>
        }
      >
        <div className="space-y-3">
          <p className="text-sm text-secondary">{t('l7.admin.members.remove.body')}</p>
          <fieldset className="space-y-2">
            <legend className="label">{t('l7.admin.members.remove.branch')}</legend>
            {removalBranches().map((option) => (
              <label key={option} className="flex items-start gap-2 text-sm">
                <input
                  type="radio"
                  name="removal-branch"
                  value={option}
                  checked={branch === option}
                  onChange={() => setBranch(option)}
                  className="mt-1"
                />
                <span>
                  <span className="font-medium">{t(`l7.admin.members.branch.${option}`)}</span>
                  <span className="block text-xs text-tertiary">
                    {t(`l7.admin.members.branch.${option}.hint`)}
                  </span>
                </span>
              </label>
            ))}
          </fieldset>
          {branch === 'transfer' && removing && (
            <SelectField
              label={t('l7.admin.members.remove.recipient')}
              value={recipientId}
              onChange={(e) => setRecipientId(e.target.value)}
            >
              <option value="">{t('l7.admin.members.remove.recipient.choose')}</option>
              {transferRecipients(members, removing).map((m) => (
                <option key={m.id} value={m.id}>
                  {memberName(m)}
                </option>
              ))}
            </SelectField>
          )}
          {removalCheck && <Callout tone="warning">{removalCheck}</Callout>}
          <p className="text-xs text-tertiary">
            {t('l7.admin.members.remove.restore', { days: REMOVAL_RESTORE_DAYS })}
          </p>
        </div>
      </Sheet>
    </div>
  )
}
