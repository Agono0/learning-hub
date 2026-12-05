'use client'

/**
 * /workspace-admin: the admin console for one workspace (spec 15.4, 15.14, 15.2).
 *
 * Five tabs, and each one carries a set of core rules that had no screen at all:
 * members (a role change that respects the grant ceiling, a removal that names what happens to
 * the member's private pages), ownership transfer, domain join, plan and limits, and the danger
 * zone (scheduled delete, page workspaces).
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
import { apiGet, apiSend } from '@/lib/transport'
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
  const [workspaceId, setWorkspaceId] = useState('')
  const [renaming, setRenaming] = useState(false)
  // The rename control is a field on the page, not `window.prompt`: a native dialog carries the
  // browser's words in the browser's language, cannot show the refusal beside the field, and can be
  // suppressed entirely, after which the button would silently do nothing.
  const [renameValue, setRenameValue] = useState<string | null>(null)
  const [identityNotice, setIdentityNotice] = useState<string | null>(null)
  const [identityRefused, setIdentityRefused] = useState(false)
  const [members, setMembers] = useState<MemberListEntry[] | null>(null)
  const [selfMemberId, setSelfMemberId] = useState<string | null>(null)
  const [membersFailed, setMembersFailed] = useState(false)
  const [tab, setTab] = useState<AdminTabKey>('members')

  useEffect(() => {
    let alive = true
    apiGet<{ workspaces?: WorkspaceRow[] }>('/api/admin/workspaces')
      .then((body) => {
        if (!alive) return
        const list = body.workspaces ?? []
        setWorkspaces(list)
        setWorkspaceId((cur) => (cur && list.some((w) => w.id === cur) ? cur : (list[0]?.id ?? '')))
      })
      .catch(() => alive && (setWorkspacesFailed(true), setWorkspaces([])))
    return () => {
      alive = false
    }
  }, [])

  const loadMembers = useCallback(async () => {
    if (!workspaceId) return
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
  }, [workspaceId])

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
    setIdentityRefused(false)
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
    } catch {
      // The refusal sits next to the field: a caller without settings.workspace is told which
      // permission the change needs rather than left to guess, and the field keeps the name.
      setIdentityRefused(true)
      setIdentityNotice(t('l7.admin.identity.refused'))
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
          <Callout tone="danger">{t('l7.admin.common.error')}</Callout>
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
            setIdentityRefused(false)
            setRenameValue(workspace.name)
          }}
        >
          {t('l7.admin.identity.rename')}
        </Button>
        {identityNotice && (
          <span
            role={identityRefused ? 'alert' : undefined}
            className={identityRefused ? 'text-sm text-danger' : 'text-sm text-secondary'}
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

      {membersFailed && <Callout tone="danger">{t('l7.admin.common.error')}</Callout>}

      {/* DOR-001 rule 3: the mark in plain words with the date, never a scare banner. */}
      {members === null ? null : <ActivityNote members={members} />}

      <Tabs items={tabs} value={tab} onChange={setTab} label={t('l7.admin.page.tabs')} />

      {shared === null ? (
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
