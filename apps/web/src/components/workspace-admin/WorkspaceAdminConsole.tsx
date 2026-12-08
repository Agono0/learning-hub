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
import { consolePanelVisible } from '@learning-hub/core/workspace/capabilities'
import { PageHeader, Button, Callout, SelectField, Skeleton, EmptyState } from '@/ui'
import { Tabs } from '@/ui/Tabs'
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
  // A refusal is not a failure. `audit.read` is the capability the console's own workspace read
  // asks for, so a seat without it is told the console cannot be shown rather than offered a
  // Try again button that can only be refused again.
  const [workspacesRefused, setWorkspacesRefused] = useState(false)
  const [workspacesAttempt, setWorkspacesAttempt] = useState(0)
  const [workspaceId, setWorkspaceId] = useState('')
  // The member list is `members.read` on this workspace; a seat without it is not shown a list its
  // own route would refuse. Same table, same answer as the nav entry for /workspace-members.
  const held = useViewerPowers(workspaceId || null)
  const canReadMembers = held === null ? null : held.includes('members.read')
  const [renaming, setRenaming] = useState(false)
  const [identityNotice, setIdentityNotice] = useState<string | null>(null)
  const [identityFailed, setIdentityFailed] = useState(false)
  const [members, setMembers] = useState<MemberListEntry[] | null>(null)
  const [selfMemberId, setSelfMemberId] = useState<string | null>(null)
  // Which way the member read went wrong: a refusal is the seat's answer and says so, a failure
  // is the read's and offers it again.
  const [membersFailure, setMembersFailure] = useState<'refused' | 'failed' | null>(null)
  const [tab, setTab] = useState<AdminTabKey>('members')
  // WIC-001 rule 2: the rename is a field on this page, not a browser prompt. A prompt carried
  // the browser's own words, could not show the refusal beside the field, and could be suppressed
  // so the control did nothing.
  const [renameOpen, setRenameOpen] = useState(false)
  const [renameValue, setRenameValue] = useState('')

  const submitRename = useCallback(
    async (target: WorkspaceRow) => {
      const name = renameValue.trim()
      if (!name || name === target.name) {
        setRenameOpen(false)
        return
      }
      setRenaming(true)
      setIdentityNotice(null)
      setIdentityFailed(false)
      try {
        const body = await apiSend<{ workspace?: { name: string; slug: string } }>(
          `/api/admin/workspace/identity?workspaceId=${encodeURIComponent(target.id)}`,
          'PATCH',
          { name },
        )
        const renamed = body.workspace?.name ?? name
        setWorkspaces((list) =>
          list ? list.map((w) => (w.id === target.id ? { ...w, name: renamed } : w)) : list,
        )
        setIdentityFailed(false)
        setIdentityNotice(t('l7.admin.identity.renamed', { name: renamed }))
        setRenameOpen(false)
      } catch (error) {
        // A refusal is not a failure. Only a 403 is about the permission, and that line sits next
        // to the control; a 500, a timeout or an offline browser says the change did not go through
        // and says nothing about what this person may do.
        setIdentityFailed(true)
        setIdentityNotice(
          error instanceof HubApiError && error.status === 403
            ? t('l7.admin.identity.refused')
            : writeFailureText(error, 'failure.what.newName'),
        )
      } finally {
        setRenaming(false)
      }
    },
    [renameValue, t],
  )

  useEffect(() => {
    // retry counter: bumping it re-runs this effect
    void workspacesAttempt
    let alive = true
    setWorkspacesFailed(false)
    setWorkspacesRefused(false)
    apiGet<{ workspaces?: WorkspaceRow[] }>('/api/admin/workspaces')
      .then((body) => {
        if (!alive) return
        const list = body.workspaces ?? []
        setWorkspaces(list)
        setWorkspaceId((cur) => (cur && list.some((w) => w.id === cur) ? cur : (list[0]?.id ?? '')))
      })
      // A failed read is not an empty list: leave `workspaces` null so the failure branch,
      // not the no-workspace state, answers. A 403 is not a failed read either: it is this
      // seat's answer about this screen.
      .catch((error) => {
        if (!alive) return
        setWorkspacesRefused(error instanceof HubApiError && error.status === 403)
        setWorkspacesFailed(true)
      })
    return () => {
      alive = false
    }
  }, [workspacesAttempt])

  const loadMembers = useCallback(async () => {
    if (!workspaceId || canReadMembers !== true) return
    setMembersFailure(null)
    try {
      const body = await apiGet<MembersResponse>('/api/admin/members', {
        workspaceId,
        limit: 200,
      })
      setMembers(body.members ?? [])
      setSelfMemberId(body.selfMemberId ?? null)
    } catch (error) {
      // The seat holds `members.read` and was still refused, so the powers answer was stale. That
      // is said in the words for it, not as a load error the reader is invited to retry.
      setMembersFailure(error instanceof HubApiError && error.status === 403 ? 'refused' : 'failed')
      setMembers([])
      setSelfMemberId(null)
    }
  }, [workspaceId, canReadMembers])

  useEffect(() => {
    setMembers(null)
    void loadMembers()
  }, [loadMembers])

  const workspace = workspaces?.find((w) => w.id === workspaceId) ?? null
  const self = useMemo(
    () => (members ?? []).find((m) => m.id === selfMemberId) ?? null,
    [members, selfMemberId],
  )

  // A panel is drawn only for a seat that holds the capability its own route asks for (#4439):
  // the route refuses the panel's read and every action on it, so drawing it would hand the
  // viewer a screen of controls that cannot work. The map is in core beside the nav's, so the
  // console and the navigation answer from one table.
  const tabs = useMemo(
    () =>
      ADMIN_TABS.filter((entry) => consolePanelVisible(held, entry.key)).map((entry) => ({
        key: entry.key,
        label: t(entry.labelKey),
      })),
    [held, t],
  )
  // The tab whose panel renders: the one the reader asked for when this seat may open it, else the
  // first it may open. This is derived, not state, so a powers answer that arrives after the first
  // paint moves the selection instead of leaving it on a panel that is no longer offered.
  const activeTab: AdminTabKey | null = tabs.some((entry) => entry.key === tab)
    ? tab
    : (tabs[0]?.key ?? null)

  // Renaming the workspace is `settings.workspace` on its own route
  // (`handlers/admin/workspace/identity/route.ts`), not a console panel, so it is gated here beside
  // the panels rather than by the panel table: a seat the console draws for but that cannot rename
  // was handed a control whose every submit is a 403. Unknown powers are not a yes, the rule the
  // nav and the panels use, so the control waits for the answer.
  const canRename = held !== null && held.includes('settings.workspace')

  const header = (
    <PageHeader
      title={t('l7.admin.page.title')}
      subtitle={t('l7.admin.page.subtitle')}
      icon={<Building2 className="h-5 w-5" />}
    />
  )

  if (workspaces === null) {
    return (
      <div className="space-y-5 pb-8">
        {header}
        {workspacesRefused ? (
          <div className="space-y-2" data-testid="workspace-admin-not-offered">
            <Callout tone="neutral">{t('l7.admin.common.notOffered')}</Callout>
          </div>
        ) : workspacesFailed ? (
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

  // A seat whose powers are known and hold none of the console's capabilities can open no panel.
  // Before this the page drew a workspace picker, a rename control and an empty body, which is a
  // screen promising work that every route behind it would refuse (#nav-capability).
  if (held !== null && tabs.length === 0) {
    return (
      <div dir={dir} className="space-y-5 pb-8">
        {header}
        <div className="space-y-2" data-testid="workspace-admin-not-offered">
          <Callout tone="neutral">{t('l7.admin.common.notOffered')}</Callout>
        </div>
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
      {canRename ? (
        <div className="flex flex-wrap items-center gap-3">
          <Button
            variant="ghost"
            data-testid="admin-rename-open"
            disabled={!workspace || renaming}
            onClick={() => {
              if (!workspace) return
              setRenameValue(workspace.name)
              setIdentityNotice(null)
              setIdentityFailed(false)
              setRenameOpen(true)
            }}
          >
            {t('l7.admin.identity.rename')}
          </Button>
          {renameOpen && workspace ? (
            <form
              data-testid="admin-rename"
              className="flex flex-wrap items-center gap-2"
              onSubmit={(event) => {
                event.preventDefault()
                void submitRename(workspace)
              }}
            >
              <label className="flex items-center gap-2 text-sm">
                <span className="text-tertiary">{t('l7.admin.identity.name.label')}</span>
                <input
                  className="rounded border px-2 py-1"
                  value={renameValue}
                  onChange={(event) => setRenameValue(event.target.value)}
                  disabled={renaming}
                />
              </label>
              <Button variant="secondary" size="sm" type="submit" disabled={renaming}>
                {t('l7.admin.identity.rename.save')}
              </Button>
              <Button
                variant="ghost"
                size="sm"
                type="button"
                disabled={renaming}
                onClick={() => setRenameOpen(false)}
              >
                {t('l7.admin.identity.rename.cancel')}
              </Button>
            </form>
          ) : null}
          {identityNotice && (
            <span
              role={identityFailed ? 'alert' : undefined}
              className={identityFailed ? 'text-sm text-danger' : 'text-sm text-secondary'}
            >
              {identityNotice}
            </span>
          )}
        </div>
      ) : null}

      {membersFailure ? (
        <div className="space-y-2" data-testid="workspace-admin-members-failed">
          <Callout tone="danger">
            {membersFailure === 'refused'
              ? t('l7.admin.common.membersRefused')
              : t('l7.admin.common.error')}
          </Callout>
          {membersFailure === 'failed' ? (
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
          ) : null}
        </div>
      ) : null}

      {/* DOR-001 rule 3: the mark in plain words with the date, never a scare banner. */}
      {members === null ? null : <ActivityNote members={members} />}

      {activeTab === null ? null : (
        <Tabs items={tabs} value={activeTab} onChange={setTab} label={t('l7.admin.page.tabs')} />
      )}

      {activeTab === null || membersFailure !== null ? null : shared === null ? (
        <Skeleton className="h-64 w-full" />
      ) : activeTab === 'members' ? (
        <MembersPanel {...shared} />
      ) : activeTab === 'ownership' ? (
        <OwnershipPanel {...shared} />
      ) : activeTab === 'domain' ? (
        <DomainPanel {...shared} />
      ) : activeTab === 'plan' ? (
        <PlanLimitsPanel {...shared} />
      ) : activeTab === 'policy' ? (
        <PolicyPanel {...shared} />
      ) : activeTab === 'announcements' ? (
        <AnnouncementsPanel {...shared} />
      ) : activeTab === 'handover' ? (
        <HandoverPanel {...shared} />
      ) : activeTab === 'danger' ? (
        <DangerZonePanel {...shared} />
      ) : null}
    </div>
  )
}
