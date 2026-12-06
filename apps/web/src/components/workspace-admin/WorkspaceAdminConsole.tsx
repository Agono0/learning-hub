'use client'

/**
 * /workspace-admin: the admin console for one workspace (spec 15.4, 15.14, 15.2).
 *
 * Eight tabs, and each one carries a set of core rules that had no screen at all:
 * members (a role change that respects the grant ceiling, a removal that names what happens to
 * the member's private pages), ownership transfer, domain join, plan and limits, policy,
 * announcements to everyone, handover, and the danger zone (scheduled delete, page workspaces).
 *
 * Two things make this different from a form over an API. First, it acts as the signed-in person:
 * the member list says which row that is, so the console never asks "which member are you".
 * Second, every panel runs the same pure rule the server runs before it sends anything, so a
 * refusal is stated next to the control instead of arriving as a failed request.
 */
import { useCallback, useEffect, useMemo, useState } from 'react'
import { Building2 } from 'lucide-react'
import type { Translator } from '@learning-hub/core/i18n/index'
import type { MemberListEntry } from '@learning-hub/core/workspace'
import {
  PageHeader,
  Button,
  Callout,
  SelectField,
  Skeleton,
  Tabs,
  EmptyState,
  TextField,
} from '@/ui'
import { useStoredSetting } from '@/lib/settings-store'
import { useViewerPowers } from '@/lib/console-workspace'
import { HubApiError, apiGet, apiSend } from '@/lib/transport'
import { ADMIN_TABS, type AdminTabKey, memberName } from '@/lib/workspace-admin-controller'
import { MembersPanel } from './MembersPanel'
import { OwnershipPanel } from './OwnershipPanel'
import { DomainPanel } from './DomainPanel'
import { PlanLimitsPanel } from './PlanLimitsPanel'
import { PolicyPanel } from './PolicyPanel'
import { AnnouncementsPanel } from './AnnouncementsPanel'
import { HandoverPanel } from './HandoverPanel'
import { ActivityNote } from './ActivityNote'
import { DangerZonePanel } from './DangerZonePanel'
import { useAppTranslator } from '@/lib/use-app-translator'
import { writeFailureText } from '@/lib/write-failure'
import './workspace-admin-lane-catalogs'

export interface WorkspaceRow {
  id: string
  name: string
  slug: string
}

export interface MembersResponse {
  members?: MemberListEntry[]
  selfMemberId?: string | null
}

export interface PanelProps {
  workspaceId: string
  workspaceName: string
  members: MemberListEntry[]
  selfMemberId: string | null
  t: Translator['t']
  reload: () => void
}

export function WorkspaceAdminConsole() {
  const locale = useStoredSetting<string>('language.locale')
  const { t, dir } = useAppTranslator(locale)

  const [workspaces, setWorkspaces] = useState<WorkspaceRow[] | null>(null)
  const [workspacesFailed, setWorkspacesFailed] = useState(false)
  const [workspacesAttempt, setWorkspacesAttempt] = useState(0)
  const [workspaceId, setWorkspaceId] = useState('')
  // The member list is `members.read` on this workspace; a seat without it is not shown a list its
  // own route would refuse. Same table, same answer as the nav entry for /workspace-members.
  const held = useViewerPowers(workspaceId || null)
  const canReadMembers = held === null ? null : held.includes('members.read')
  const [renaming, setRenaming] = useState(false)
  // The rename control is a field on the page, not `window.prompt`: a native dialog carries the
  // browser's words in the browser's language, cannot show the refusal beside the field, and can be
  // suppressed entirely, after which the button would silently do nothing.
  const [renameValue, setRenameValue] = useState<string | null>(null)
  const [identityNotice, setIdentityNotice] = useState<string | null>(null)
  const [identityFailed, setIdentityFailed] = useState(false)
  const [members, setMembers] = useState<MemberListEntry[] | null>(null)
  const [selfMemberId, setSelfMemberId] = useState<string | null>(null)
  const [membersFailed, setMembersFailed] = useState(false)
  const [tab, setTab] = useState<AdminTabKey>('members')

  useEffect(() => {
    let alive = true
    setWorkspacesFailed(false)
    apiGet<{ workspaces?: WorkspaceRow[] }>('/api/admin/workspaces')
      .then((body) => {
        if (!alive) return
        const list = body.workspaces ?? []
        setWorkspaces(list)
        setWorkspaceId((cur) => (cur && list.some((w) => w.id === cur) ? cur : (list[0]?.id ?? '')))
      })
      // A failed read is not an empty list: leave `workspaces` null so the failure branch,
      // not the no-workspace state, answers.
      .catch(() => alive && setWorkspacesFailed(true))
    return () => {
      alive = false
    }
  }, [workspacesAttempt])

  const loadMembers = useCallback(async () => {
    if (!workspaceId || canReadMembers !== true) return
    setMembersFailed(false)
    try {
      const body = await apiGet<MembersResponse>('/api/admin/members', {
        workspaceId,
        limit: 200,
      })
      setMembers(body.members ?? [])
      setSelfMemberId(body.selfMemberId ?? null)
    } catch {
      setMembersFailed(true)
      setMembers([])
      setSelfMemberId(null)
    }
  }, [workspaceId, canReadMembers])

  useEffect(() => {
    setMembers(null)
    void loadMembers()
  }, [loadMembers])

  const workspace = workspaces?.find((w) => w.id === workspaceId) ?? null

  const submitRename = async (value: string) => {
    if (!workspace) return
    const name = value.trim()
    if (name === '' || name === workspace.name) {
      setRenameValue(null)
      return
    }
    setRenaming(true)
    setIdentityNotice(null)
    setIdentityFailed(false)
    try {
      const body = await apiSend<{ workspace?: { name: string; slug: string } }>(
        `/api/admin/workspace/identity?workspaceId=${encodeURIComponent(workspace.id)}`,
        'PATCH',
        { name },
      )
      const renamed = body.workspace?.name ?? name
      setWorkspaces((list) =>
        list ? list.map((w) => (w.id === workspace.id ? { ...w, name: renamed } : w)) : list,
      )
      setIdentityNotice(t('l7.admin.identity.renamed', { name: renamed }))
      setRenameValue(null)
    } catch (error: unknown) {
      // A refusal is not a failure. Only a 403 is about the permission, and that line sits next to
      // the field; a 500, a timeout or an offline browser says the change did not go through and
      // says nothing about what this person may do.
      setIdentityFailed(true)
      setIdentityNotice(
        error instanceof HubApiError && error.status === 403
          ? t('l7.admin.identity.refused')
          : writeFailureText(error, 'failure.what.newName'),
      )
    } finally {
      setRenaming(false)
    }
  }
  const self = useMemo(
    () => (members ?? []).find((m) => m.id === selfMemberId) ?? null,
    [members, selfMemberId],
  )

  const tabs = useMemo(
    () => ADMIN_TABS.map((entry) => ({ key: entry.key, label: t(entry.labelKey) })),
    [t],
  )

  if (workspaces === null) {
    return (
      <div className="space-y-5 pb-8">
        <PageHeader
          title={t('l7.admin.page.title')}
          subtitle={t('l7.admin.page.subtitle')}
          icon={<Building2 className="h-5 w-5" />}
        />
        {workspacesFailed ? (
          <div className="space-y-2" data-testid="workspace-admin-workspaces-failed">
            <Callout tone="danger">{t('l7.admin.common.error')}</Callout>
            <Button
              variant="secondary"
              size="sm"
              onClick={() => {
                setWorkspaces(null)
                setWorkspacesAttempt((n) => n + 1)
              }}
            >
              {t('l7.admin.common.retry')}
            </Button>
          </div>
        ) : (
          <Skeleton className="h-48 w-full" />
        )}
      </div>
    )
  }

  if (workspaces.length === 0) {
    return (
      <div className="space-y-5 pb-8">
        <PageHeader
          title={t('l7.admin.page.title')}
          subtitle={t('l7.admin.page.subtitle')}
          icon={<Building2 className="h-5 w-5" />}
        />
        <EmptyState title={t('l7.admin.common.noWorkspace.title')}>
          {t('l7.admin.common.noWorkspace.body')}
        </EmptyState>
      </div>
    )
  }

  const shared: PanelProps | null =
    workspace && members !== null
      ? {
          workspaceId: workspace.id,
          workspaceName: workspace.name,
          members,
          selfMemberId,
          t,
          reload: () => void loadMembers(),
        }
      : null

  return (
    <div dir={dir} className="space-y-5 pb-8">
      <PageHeader
        title={t('l7.admin.page.title')}
        subtitle={t('l7.admin.page.subtitle')}
        icon={<Building2 className="h-5 w-5" />}
      />

      <div className="grid gap-3 sm:grid-cols-2">
        <SelectField
          label={t('l7.admin.common.workspace')}
          value={workspaceId}
          onChange={(e) => setWorkspaceId(e.target.value)}
        >
          {workspaces.map((w) => (
            <option key={w.id} value={w.id}>
              {w.name}
            </option>
          ))}
        </SelectField>
        <div className="self-end pb-2 text-sm text-secondary">
          {members === null
            ? t('l7.admin.common.loading')
            : self
              ? t('l7.admin.common.actingAs', { name: memberName(self) })
              : t('l7.admin.common.noSeat')}
        </div>
      </div>

      {/*
        WIC-001 rule 2: the name is what people read and the slug is the address. This control
        sends a name and nothing else, and the answer carries the slug back unchanged, so the
        screen never offers to change an address it has no business changing.
      */}
      <div className="flex flex-wrap items-center gap-3">
        <Button
          variant="ghost"
          disabled={!workspace || renaming}
          data-testid="admin-rename-open"
          onClick={() => {
            if (!workspace) return
            setIdentityNotice(null)
            setIdentityFailed(false)
            setRenameValue(workspace.name)
          }}
        >
          {t('l7.admin.identity.rename')}
        </Button>
        {identityNotice && (
          <span
            role={identityFailed ? 'alert' : undefined}
            className={identityFailed ? 'text-sm text-danger' : 'text-sm text-secondary'}
          >
            {identityNotice}
          </span>
        )}
      </div>

      {renameValue !== null && (
        <form
          className="flex flex-wrap items-end gap-2"
          data-testid="admin-rename"
          onSubmit={(e) => {
            e.preventDefault()
            void submitRename(renameValue)
          }}
        >
          <TextField
            label={t('l7.admin.identity.name.label')}
            value={renameValue}
            autoFocus
            onChange={(e) => setRenameValue(e.target.value)}
          />
          <Button type="submit" disabled={renaming || renameValue.trim() === ''}>
            {t('l7.admin.identity.rename.save')}
          </Button>
          <Button variant="ghost" type="button" onClick={() => setRenameValue(null)}>
            {t('l7.admin.identity.rename.cancel')}
          </Button>
        </form>
      )}
      {membersFailed ? (
        <div className="space-y-2" data-testid="workspace-admin-members-failed">
          <Callout tone="danger">{t('l7.admin.common.error')}</Callout>
          <Button
            variant="secondary"
            size="sm"
            onClick={() => {
              setMembers(null)
              void loadMembers()
            }}
          >
            {t('l7.admin.common.retry')}
          </Button>
        </div>
      ) : null}

      {/* DOR-001 rule 3: the mark in plain words with the date, never a scare banner. */}
      {members === null ? null : <ActivityNote members={members} />}

      {canReadMembers === false ? null : (
        <Tabs items={tabs} value={tab} onChange={setTab} label={t('l7.admin.page.tabs')} />
      )}

      {membersFailed ? null : shared === null ? (
        <Skeleton className="h-64 w-full" />
      ) : tab === 'members' ? (
        <MembersPanel {...shared} />
      ) : tab === 'ownership' ? (
        <OwnershipPanel {...shared} />
      ) : tab === 'domain' ? (
        <DomainPanel {...shared} />
      ) : tab === 'plan' ? (
        <PlanLimitsPanel {...shared} />
      ) : tab === 'policy' ? (
        <PolicyPanel {...shared} />
      ) : tab === 'announcements' ? (
        <AnnouncementsPanel {...shared} />
      ) : tab === 'handover' ? (
        <HandoverPanel {...shared} />
      ) : (
        <DangerZonePanel {...shared} />
      )}
    </div>
  )
}
