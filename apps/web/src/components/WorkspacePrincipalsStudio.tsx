'use client'

/**
 * The members list with principal states (spec 11 PRM-104, PRM-106, PRM-107,
 * PRM-108).
 *
 * Three things this screen refuses to do:
 *
 * - it never shows a role beside a principal whose state removes access. A
 *   pending invitee, a suspended account and a deleted account get the state
 *   chip instead, so nobody reads "editor" and assumes they can open a page;
 * - it never offers a role above the actor's own (PRM-107): the select is
 *   built from `grantableRoles`, and the line above it says the ceiling in
 *   words, because a missing option is easy to miss;
 * - it never hides the seat count: the header shows `3 of 5` (PRM-106 rule 6).
 *
 * Like the other admin screens it asks which workspace is being managed; the
 * API enforces the capability on the signed-in member.
 *
 * The actor's own role is read through `useAccess`, which is the same answer the editor uses
 * (PRM-102): the panel re-reads it on window focus and on the server's `workspace.access.changed`
 * event, so a role change reaches an open tab without a reload, and a narrowing turns the controls
 * off instead of leaving them there to be refused one click at a time.
 */
import React, { useCallback, useEffect, useRef, useState } from 'react'
import { grantableRoles } from '@learning-hub/core/access'
import { roleCan } from '@learning-hub/core/workspace/capabilities'
import { type BuiltinRole, type PrincipalState } from '@learning-hub/core/workspace'
import { Badge, Button, Callout, EmptyState, PageHeader, Skeleton } from '@/ui'
import { PrincipalChip } from '@/components/PrincipalChip'
import { WorkspaceInvitesPanel } from '@/components/WorkspaceInvitesPanel'
import { AccessDowngradeNotice } from '@/components/permissions/AccessDowngradeNotice'
import { FocusTrap } from '@/ui/FocusTrap'
import { useModalOverlay } from '@/lib/modal-overlay'
import { useStoredSetting } from '@/lib/settings-store'
import { useAccess } from '@/lib/use-access'
import { HubApiError, apiGet, apiSend } from '@/lib/transport'
import { useAppTranslator } from '@/lib/use-app-translator'
import { MotionSurface } from '@/motion'
import '@/ui/lane-catalogs/subsets/src-components--l11-access-notice'
import '@/ui/lane-catalogs/subsets/src-components--l5e-principals'

interface WorkspaceRow {
  id: string
  name: string
}

interface PrincipalRow {
  id: string
  email: string
  displayName: string
  handle: string | null
  role: string
  state: PrincipalState
  canRead: boolean
  selectable: boolean
  countsAsSeat: boolean
}

const ROLES: BuiltinRole[] = ['owner', 'admin', 'editor', 'commenter', 'viewer']

/**
 * The status and code of a refused request, read without depending on the error class. The transport
 * throws `HubApiError` with both, and a test that mocks the transport hands back a plain object, so
 * the panel asks the shape rather than the prototype.
 */
function apiFailureStatus(err: unknown): number | null {
  if (typeof err !== 'object' || err === null) return null
  const status = (err as { status?: unknown }).status
  return typeof status === 'number' ? status : null
}

export function WorkspacePrincipalsStudio() {
  const locale = useStoredSetting<string>('language.locale')
  const { t } = useAppTranslator(locale)

  const [workspaces, setWorkspaces] = useState<WorkspaceRow[] | null>(null)
  const [workspaceId, setWorkspaceId] = useState('')
  const [principals, setPrincipals] = useState<PrincipalRow[] | null>(null)
  // The caller's own member id in the managed workspace. `/api/workspace/principals` already
  // answers it (`selfMemberId`), and the invite routes check the claim against the member row, so it
  // has to come from the server rather than from anything this page could set.
  const [selfMemberId, setSelfMemberId] = useState<string | null>(null)
  const [includeRemoved, setIncludeRemoved] = useState(false)
  // The plan's seat cap, read from the route that owns it. `null` means no limit is set or the read
  // has not answered; the badge then shows the count alone rather than a cap this screen invented.
  const [seatCap, setSeatCap] = useState<number | null>(null)
  // A member or an admin holds a session too, and the workspace list is owner-only, so a 403 here is
  // a permission answer rather than a failed load.
  const [refused, setRefused] = useState(false)
  const [failed, setFailed] = useState(false)
  const [notice, setNotice] = useState<string | null>(null)
  // PRM-103 rule 1: the removal dialog needs a target before confirm enables.
  const [removing, setRemoving] = useState<PrincipalRow | null>(null)
  const [reassignTo, setReassignTo] = useState('')
  // Removing someone's access is a modal confirmation: the trap contains the keyboard, and the
  // overlay takes body scroll and marks the members list behind it inert so a screen reader
  // cannot read or tab into it mid-grant.
  const removalRef = useRef<HTMLDivElement | null>(null)
  useModalOverlay(removalRef, removing !== null)
  // A role change is confirmed like the removal is: the select fires on a keystroke, and nothing else
  // on this panel changes a person's access without a second look.
  const [roleChange, setRoleChange] = useState<{ row: PrincipalRow; role: string } | null>(null)
  const roleRef = useRef<HTMLDivElement | null>(null)
  useModalOverlay(roleRef, roleChange !== null)
  // PRM-102 rule 5 asks whether this screen holds an unsaved change. It does exactly while one of
  // its two confirm dialogs is open: a chosen role, or a chosen recipient for a removal. That value
  // used to be the constant `false`, so `blockSave` could never be true and the sentence a refused
  // save shows could never be reached.
  const editing = roleChange !== null || removing !== null

  // A retry has to re-run the read that failed. The member list and the workspace list are two
  // reads and the panel cannot tell which one failed, so it runs both: `loadWorkspaces` re-runs the
  // workspace read, `load` re-runs the members. The retry calls the readers rather than bumping a
  // counter the effect would have to depend on: a dependency the effect never reads is a hooks-gate
  // finding, and the counter bought nothing the call does not.
  const loadWorkspaces = useCallback(async () => {
    try {
      const body = await apiGet<{ workspaces?: WorkspaceRow[] }>('/api/admin/workspaces')
      const list = body.workspaces ?? []
      setWorkspaces(list)
      setWorkspaceId((cur) => cur || (list[0]?.id ?? ''))
    } catch (err: unknown) {
      const status = apiFailureStatus(err)
      setRefused(status === 401 || status === 403)
      setFailed(true)
    }
  }, [])

  useEffect(() => {
    void loadWorkspaces()
  }, [loadWorkspaces])

  // The seat cap belongs to the plan, so it comes from the billing summary, which reports it as
  // `seats.limit` (null when the plan sets no limit). A refusal leaves the cap unknown, not zero.
  useEffect(() => {
    if (!workspaceId) return
    let alive = true
    apiGet<{ seats?: { limit?: number | null } }>(
      `/api/billing/summary?workspaceId=${encodeURIComponent(workspaceId)}`,
    )
      .then((body) => {
        if (!alive) return
        const limit = body.seats?.limit
        setSeatCap(typeof limit === 'number' ? limit : null)
      })
      .catch(() => alive && setSeatCap(null))
    return () => {
      alive = false
    }
  }, [workspaceId])

  // PRM-102: one reader for the actor's role, re-read on focus and on the server's event.
  const access = useAccess(workspaceId, undefined, { editing })
  const actorRole = (access.state?.role ?? null) as BuiltinRole | null
  // A narrowing (or a removal) turns every control on the panel off: rule 5's read-only switch.
  // Before the first answer arrives `change` says "removed" (no answer at all is not a role), so the
  // switch waits for a first answer rather than reading that initial state as a narrowing.
  const answered = access.before !== null || access.after !== null
  const narrowed = answered && (access.change.readOnly || access.change.kind === 'removed')
  const canManage = actorRole !== null && !narrowed
  // Managing members is a capability, not a rank. `grantableRoles` filters by rank and hands a viewer
  // its own role back, so it cannot answer this; the write is refused for any role without
  // `members.remove`, and the controls follow the same answer.
  const canWrite =
    canManage && actorRole !== null && roleCan({ baseRole: actorRole }, 'members.remove')

  const load = useCallback(async () => {
    if (!workspaceId) return
    setPrincipals(null)
    try {
      const list = await apiGet<{ principals?: PrincipalRow[]; selfMemberId?: string | null }>(
        `/api/workspace/principals?workspaceId=${workspaceId}${includeRemoved ? '&includeRemoved=1' : ''}`,
      )
      setPrincipals(list.principals ?? [])
      setSelfMemberId(list.selfMemberId ?? null)
      setFailed(false)
    } catch {
      setFailed(true)
      setPrincipals([])
    }
  }, [workspaceId, includeRemoved])

  useEffect(() => {
    void load()
  }, [load])

  // Members stay null while this runs, so the panel shows its skeleton rather than an empty list:
  // a retry that has not answered yet is not a member list with nobody in it.
  const retry = useCallback(() => {
    setFailed(false)
    setRefused(false)
    setPrincipals(null)
    void loadWorkspaces()
    void load()
  }, [load, loadWorkspaces])

  /**
   * A write from a panel whose actor has just been narrowed is refused here rather than sent: the
   * server would refuse it too, and the person needs the sentence before the click, not after.
   */
  // Rule 5, at the point of saving: the open change is dropped and the person is told why it did
  // not save, rather than the dialog staying open over a write that will be refused.
  const onSaveBlocked = useCallback(
    (input: { key: string; role: string | null }) => {
      setRoleChange(null)
      setRemoving(null)
      setReassignTo('')
      setNotice(t(input.key, { role: input.role ?? '' }))
    },
    [t],
  )

  const refuseIfNarrowed = (): boolean => {
    if (!narrowed) return false
    setNotice(t('l11.access.read-only'))
    return true
  }

  /**
   * What to say when a write comes back refused. A 400 on these routes is the body schema
   * rejecting the request, which is not an authority refusal: telling an owner "you can grant up
   * to editor" because their request was malformed says they lack authority they have. Only a 403
   * is the authority answer; anything else says something neutral rather than something confident
   * and wrong.
   */
  const writeFailureNotice = (error: unknown): string => {
    if (error instanceof HubApiError) {
      // The two refusals that most often stop a team being administered, in the reader's language
      // rather than as the server's English sentence (#2901 follow-up).
      if (error.code === 'last_owner') return t('principals.refused.lastOwner')
      if (error.code === 'last_admin') return t('principals.refused.lastAdmin')
      if (error.code === 'owner_removal') return t('principals.refused.ownerRemoval')
      if (error.status === 400) return t('principals.write.rejected')
      if (error.status === 403) {
        return actorRole
          ? t('principals.ceiling', { role: actorRole })
          : t('principals.role.readOnly')
      }
    }
    return t('principals.write.failed')
  }

  const changeRole = async (memberId: string, role: string) => {
    if (refuseIfNarrowed()) return
    setNotice(null)
    try {
      await apiSend('/api/admin/members/role', 'POST', {
        workspaceId,
        memberId,
        newRole: role,
      })
      setNotice(t('principals.role.saved', { role }))
      await load()
    } catch (error) {
      setNotice(writeFailureNotice(error))
    }
  }

  const setState = async (memberId: string, action: 'suspend' | 'restore') => {
    if (refuseIfNarrowed()) return
    setNotice(null)
    try {
      // Spelled per action rather than built from the action name: the path is then a
      // literal a reader (and route-safety.test.ts) can check against a real route.
      if (action === 'suspend') {
        await apiSend('/api/workspace/principals/suspend', 'POST', { workspaceId, memberId })
      } else {
        await apiSend('/api/workspace/principals/restore', 'POST', { workspaceId, memberId })
      }
      await load()
    } catch (error) {
      setNotice(writeFailureNotice(error))
    }
  }

  const remove = async () => {
    if (!removing || !reassignTo) return
    if (refuseIfNarrowed()) return
    setNotice(null)
    try {
      // Transfer is the only branch that exists. The dialog's archive and delete options were
      // withdrawn (#2901): the removal path moves the member's owned pages to the chosen recipient on
      // every branch, so either label promised something the code does not do.
      await apiSend('/api/admin/members/remove', 'POST', {
        workspaceId,
        memberId: removing.id,
        branch: 'transfer',
        transferRecipientId: reassignTo,
      })
      setRemoving(null)
      setReassignTo('')
      setNotice(t('principals.remove.done'))
      await load()
    } catch (error) {
      setNotice(writeFailureNotice(error))
    }
  }

  const offered: BuiltinRole[] = canManage && actorRole ? grantableRoles(actorRole, ROLES) : []
  const used = principals?.filter((row) => row.countsAsSeat).length ?? 0

  if (failed) {
    return (
      <div className="grid gap-4">
        <PageHeader title={t('principals.title')} />
        <Callout tone="danger">
          {refused ? t('principals.refused.ownerOnly') : t('principals.failed')}
        </Callout>
        {refused ? null : (
          <Button variant="secondary" onClick={retry}>
            {t('principals.retry')}
          </Button>
        )}
      </div>
    )
  }

  return (
    <MotionSurface id="principals.table" as="section" className="grid gap-4">
      <PageHeader
        title={t('principals.title')}
        actions={
          <Badge>
            {t('principals.usage.label')}:{' '}
            {seatCap === null
              ? t('principals.usage.count', { used })
              : t('principals.usage', { used, cap: seatCap })}
          </Badge>
        }
      />
      {workspaces && workspaces.length > 1 ? (
        <label className="flex items-center gap-2 text-sm">
          <span>{t('principals.workspace')}</span>
          <select value={workspaceId} onChange={(event) => setWorkspaceId(event.target.value)}>
            {workspaces.map((row) => (
              <option key={row.id} value={row.id}>
                {row.name}
              </option>
            ))}
          </select>
        </label>
      ) : workspaces && workspaces[0] ? (
        <p className="text-sm text-secondary">
          {t('principals.workspace.named', {
            name: workspaces.find((row) => row.id === workspaceId)?.name ?? workspaces[0].name,
          })}
        </p>
      ) : null}
      {answered ? (
        <AccessDowngradeNotice
          before={access.before}
          after={access.after}
          editing={editing}
          onSaveBlocked={onSaveBlocked}
        />
      ) : null}
      {actorRole ? (
        <p className="text-sm text-secondary">{t('principals.ceiling', { role: actorRole })}</p>
      ) : null}
      <div className="flex items-center gap-3">
        <Button variant="ghost" onClick={() => setIncludeRemoved((cur) => !cur)}>
          {includeRemoved ? t('principals.hideRemoved') : t('principals.showRemoved')}
        </Button>
      </div>
      {notice ? <Callout tone="warning">{notice}</Callout> : null}
      {principals === null ? (
        <Skeleton className="h-16" />
      ) : principals.length === 0 ? (
        <EmptyState title={t('principals.empty')} />
      ) : (
        <ul className="grid gap-2">
          {principals.map((row) => (
            <li
              key={row.id}
              data-principal-id={row.id}
              data-principal-state={row.state}
              className="flex items-center justify-between gap-3 rounded-lg border p-3"
            >
              <div className="grid gap-1">
                <span className="font-medium">{row.displayName}</span>
                <span
                  dir="ltr"
                  style={{ unicodeBidi: 'isolate' }}
                  className="text-sm text-secondary"
                >
                  {row.handle ? `@${row.handle} · ` : ''}
                  {row.email}
                </span>
              </div>
              <div className="flex items-center gap-2">
                {row.state !== 'active' ? (
                  <PrincipalChip state={row.state} />
                ) : canManage && offered.includes(row.role as BuiltinRole) ? (
                  <select
                    aria-label={`${row.displayName}: role`}
                    value={row.role}
                    onChange={(event) => setRoleChange({ row, role: event.target.value })}
                  >
                    {offered.map((role) => (
                      <option key={role} value={role}>
                        {role}
                      </option>
                    ))}
                  </select>
                ) : (
                  <span className="text-sm text-secondary">{t('principals.role.readOnly')}</span>
                )}
                {canWrite && row.state === 'suspended' ? (
                  <Button variant="ghost" onClick={() => void setState(row.id, 'restore')}>
                    {t('principals.action.restore')}
                  </Button>
                ) : canWrite && row.state === 'active' ? (
                  <Button variant="ghost" onClick={() => void setState(row.id, 'suspend')}>
                    {t('principals.action.suspend')}
                  </Button>
                ) : null}
                {canWrite && row.state === 'active' && row.role !== 'owner' ? (
                  <Button
                    variant="ghost"
                    onClick={() => {
                      setRemoving(row)
                      setReassignTo('')
                    }}
                  >
                    {t('principals.action.remove')}
                  </Button>
                ) : null}
              </div>
            </li>
          ))}
        </ul>
      )}
      {canManage && offered.length > 0 && workspaceId ? (
        <WorkspaceInvitesPanel
          workspaceId={workspaceId}
          selfMemberId={selfMemberId}
          offered={offered}
          used={used}
          seatCap={seatCap}
          t={t}
          onChanged={() => void load()}
        />
      ) : null}

      {removing ? (
        <FocusTrap nodeRef={removalRef} onEscape={() => setRemoving(null)}>
          <div
            role="dialog"
            aria-modal="true"
            aria-label={t('principals.remove.title', { name: removing.displayName })}
            className="grid gap-3 rounded-xl border p-4"
          >
            <h3 className="font-medium">
              {t('principals.remove.title', { name: removing.displayName })}
            </h3>
            <p className="text-sm text-secondary">{t('principals.remove.body')}</p>
            <label className="grid gap-1 text-sm">
              <span>{t('principals.remove.target')}</span>
              <select value={reassignTo} onChange={(event) => setReassignTo(event.target.value)}>
                <option value="">—</option>
                {(principals ?? [])
                  .filter((row) => row.id !== removing.id && row.state === 'active')
                  .map((row) => (
                    <option key={row.id} value={row.id}>
                      {row.displayName}
                    </option>
                  ))}
              </select>
            </label>
            <div className="flex items-center gap-2">
              <Button onClick={() => void remove()} disabled={!reassignTo}>
                {t('principals.remove.confirm')}
              </Button>
              <Button variant="ghost" onClick={() => setRemoving(null)}>
                {t('principals.remove.cancel')}
              </Button>
            </div>
            {!reassignTo ? (
              <p className="text-sm text-secondary">{t('principals.remove.needTarget')}</p>
            ) : null}
          </div>
        </FocusTrap>
      ) : null}
      {roleChange ? (
        <FocusTrap nodeRef={roleRef} onEscape={() => setRoleChange(null)}>
          <div
            role="dialog"
            aria-modal="true"
            aria-label={t('principals.role.confirm.title', {
              name: roleChange.row.displayName,
              role: roleChange.role,
            })}
            className="grid gap-3 rounded-xl border p-4"
          >
            <h3 className="font-medium">
              {t('principals.role.confirm.title', {
                name: roleChange.row.displayName,
                role: roleChange.role,
              })}
            </h3>
            <p className="text-sm text-secondary">{t('principals.role.confirm.body')}</p>
            <div className="flex items-center gap-2">
              <Button
                onClick={() => {
                  const next = roleChange
                  setRoleChange(null)
                  void changeRole(next.row.id, next.role)
                }}
              >
                {t('principals.role.confirm.ok')}
              </Button>
              <Button variant="ghost" onClick={() => setRoleChange(null)}>
                {t('principals.remove.cancel')}
              </Button>
            </div>
          </div>
        </FocusTrap>
      ) : null}
      {workspaces === null ? <Skeleton className="h-6" /> : null}
    </MotionSurface>
  )
}
