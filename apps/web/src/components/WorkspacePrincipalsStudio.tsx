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
 */
import { useCallback, useEffect, useState } from 'react'
import { createTranslator } from '@learning-hub/core'
import { grantableRoles, type BuiltinRole, type PrincipalState } from '@learning-hub/core/workspace'
import { Badge, Button, Callout, EmptyState, PageHeader, Skeleton } from '@/ui'
import { PrincipalChip } from '@/components/PrincipalChip'
import { useStoredSetting } from '@/lib/settings-store'
import { apiGet, apiSend } from '@/lib/transport'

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

export function WorkspacePrincipalsStudio() {
  const locale = useStoredSetting<string>('language.locale')
  const { t } = createTranslator(locale)

  const [workspaces, setWorkspaces] = useState<WorkspaceRow[] | null>(null)
  const [workspaceId, setWorkspaceId] = useState('')
  const [principals, setPrincipals] = useState<PrincipalRow[] | null>(null)
  const [includeRemoved, setIncludeRemoved] = useState(false)
  const [actorRole, setActorRole] = useState<BuiltinRole>('viewer')
  const [usage, setUsage] = useState<{ used: number; cap: number } | null>(null)
  const [failed, setFailed] = useState(false)
  const [notice, setNotice] = useState<string | null>(null)

  useEffect(() => {
    let alive = true
    apiGet<{ workspaces?: WorkspaceRow[] }>('/api/admin/workspaces')
      .then((body) => {
        if (!alive) return
        const list = body.workspaces ?? []
        setWorkspaces(list)
        setWorkspaceId((cur) => cur || (list[0]?.id ?? ''))
      })
      .catch(() => alive && setFailed(true))
    return () => {
      alive = false
    }
  }, [])

  const load = useCallback(async () => {
    if (!workspaceId) return
    setPrincipals(null)
    try {
      const [list, access] = await Promise.all([
        apiGet<{ principals?: PrincipalRow[] }>(
          `/api/workspace/principals?workspaceId=${workspaceId}${includeRemoved ? '&includeRemoved=1' : ''}`,
        ),
        apiGet<{ role?: string | null }>(`/api/me/access?workspaceId=${workspaceId}`),
      ])
      setPrincipals(list.principals ?? [])
      setActorRole((access.role as BuiltinRole) ?? 'viewer')
    } catch {
      setFailed(true)
      setPrincipals([])
    }
  }, [workspaceId, includeRemoved])

  useEffect(() => {
    void load()
  }, [load])

  const changeRole = async (memberId: string, role: string) => {
    setNotice(null)
    try {
      await apiSend('/api/admin/members/role', 'POST', { workspaceId, memberId, newRole: role })
      await load()
    } catch {
      setNotice(t('principals.ceiling', { role: actorRole }))
    }
  }

  const setState = async (memberId: string, action: 'suspend' | 'restore') => {
    setNotice(null)
    try {
      await apiSend(`/api/workspace/principals/${action}`, 'POST', { workspaceId, memberId })
      await load()
    } catch {
      setNotice(t('principals.role.readOnly'))
    }
  }

  const offered = grantableRoles(actorRole, ROLES)
  const used = principals?.filter((row) => row.countsAsSeat).length ?? 0

  if (failed) {
    return <Callout tone="danger">{t('principals.empty')}</Callout>
  }

  return (
    <section data-motion-surface="principals.table" className="grid gap-4">
      <PageHeader
        title={t('principals.title')}
        actions={
          <Badge>
            {t('principals.usage.label')}:{' '}
            {t('principals.usage', { used: usage?.used ?? used, cap: usage?.cap ?? 5 })}
          </Badge>
        }
      />
      <p className="text-sm text-secondary">{t('principals.ceiling', { role: actorRole })}</p>
      <div className="flex items-center gap-3">
        <Button variant="ghost" onClick={() => setIncludeRemoved((cur) => !cur)}>
          {includeRemoved ? t('principals.hideRemoved') : t('principals.showRemoved')}
        </Button>
      </div>
      {notice ? <Callout tone="warning">{notice}</Callout> : null}
      {principals === null ? (
        <Skeleton lines={4} />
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
                {row.state === 'active' ? (
                  offered.includes(row.role as BuiltinRole) ? (
                    <select
                      aria-label={`${row.displayName}: role`}
                      value={row.role}
                      onChange={(event) => void changeRole(row.id, event.target.value)}
                    >
                      {offered.map((role) => (
                        <option key={role} value={role}>
                          {role}
                        </option>
                      ))}
                    </select>
                  ) : (
                    <span className="text-sm text-secondary">{t('principals.role.readOnly')}</span>
                  )
                ) : (
                  <PrincipalChip state={row.state} />
                )}
                {row.state === 'suspended' ? (
                  <Button variant="ghost" onClick={() => void setState(row.id, 'restore')}>
                    {t('principals.action.restore')}
                  </Button>
                ) : row.state === 'active' ? (
                  <Button variant="ghost" onClick={() => void setState(row.id, 'suspend')}>
                    {t('principals.action.suspend')}
                  </Button>
                ) : null}
              </div>
            </li>
          ))}
        </ul>
      )}
      {workspaces === null ? <Skeleton lines={1} /> : null}
    </section>
  )
}
