'use client'

/**
 * Custom roles screen (ADX-002, spec 15.4). Lists the built-in roles as they stand, lists the
 * workspace's custom roles, and creates one: pick a base role, then remove the capabilities it
 * should not carry. Nothing can be added beyond the base, so the screen can only narrow.
 *
 * Like the other admin screens it has no sign-in to lean on yet, so it asks which workspace and
 * which member is acting; the API enforces the capability on that member. All the rules live in
 * `@/lib/workspace-roles-controller`.
 */
import { useCallback, useEffect, useMemo, useState } from 'react'
import { Plus, ShieldCheck, UserCog } from 'lucide-react'
import { Badge, Button, Callout, EmptyState, PageHeader, Skeleton, TextField } from '@/ui'
import { useStoredSetting } from '@/lib/settings-store'
import { apiGet, apiSend } from '@/lib/transport'
import {
  ROLE_CHOICES,
  availableGroups,
  builtinSummary,
  countCapabilities,
  draftProblem,
  effectiveCapabilities,
  initialDraft,
  removedFromBase,
  toggleCapability,
  withBaseRole,
  type CustomRoleRow,
  type RoleDraft,
} from '@/lib/workspace-roles-controller'
import { useAppTranslator } from '@/lib/use-app-translator'
import { GlassPanel } from '@/components/ui/glass-panel'
import '@/ui/lane-catalogs/subsets/src-components--l5-security-vault'

interface WorkspaceRow {
  id: string
  name: string
  slug: string
}

interface MemberRow {
  id: string
  role: string
  displayName?: string | null
  email?: string | null
}

export function WorkspaceRolesStudio() {
  const locale = useStoredSetting<string>('language.locale')
  const { t } = useAppTranslator(locale)

  const [workspaces, setWorkspaces] = useState<WorkspaceRow[] | null>(null)
  const [workspaceId, setWorkspaceId] = useState('')
  const [members, setMembers] = useState<MemberRow[]>([])
  const [actorId, setActorId] = useState('')

  const [customRoles, setCustomRoles] = useState<CustomRoleRow[] | null>(null)
  const [failed, setFailed] = useState(false)
  const [draft, setDraft] = useState<RoleDraft>(() => initialDraft('editor'))
  const [formOpen, setFormOpen] = useState(false)
  const [saving, setSaving] = useState(false)
  const [savedName, setSavedName] = useState<string | null>(null)
  const [serverError, setServerError] = useState(false)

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

  useEffect(() => {
    if (!workspaceId) return
    let alive = true
    apiGet<{ members?: MemberRow[]; selfMemberId?: string | null }>('/api/admin/members', {
      workspaceId,
    })
      .then((body) => {
        if (!alive) return
        const list = body.members ?? []
        setMembers(list)
        // The actor is the signed-in member, the identity the server checks the claim against.
        // Someone else's id (such as the first owner) would fail with actor_mismatch.
        const self = body.selfMemberId ?? null
        setActorId(self !== null && list.some((m) => m.id === self) ? self : '')
      })
      .catch(() => alive && setMembers([]))
    return () => {
      alive = false
    }
  }, [workspaceId])

  const loadRoles = useCallback(async () => {
    if (!workspaceId) return
    setCustomRoles(null)
    setFailed(false)
    try {
      const body = await apiGet<{ customRoles?: CustomRoleRow[] }>('/api/admin/roles', {
        workspaceId,
      })
      setCustomRoles(body.customRoles ?? [])
    } catch {
      setFailed(true)
      setCustomRoles([])
    }
  }, [workspaceId])

  useEffect(() => {
    void loadRoles()
  }, [loadRoles])

  const existingNames = useMemo(() => (customRoles ?? []).map((r) => r.name), [customRoles])
  const problem = draftProblem(draft, existingNames)
  const groups = useMemo(() => availableGroups(draft.baseRole), [draft.baseRole])

  const create = async () => {
    if (problem || !workspaceId || !actorId) return
    setSaving(true)
    setServerError(false)
    try {
      await apiSend<{ id: string; name: string }>('/api/admin/roles', 'POST', {
        workspaceId,
        actorId,
        name: draft.name.trim(),
        baseRole: draft.baseRole,
        capabilities: draft.capabilities,
      })
      setSavedName(draft.name.trim())
      setDraft(initialDraft('editor'))
      setFormOpen(false)
      await loadRoles()
    } catch {
      setServerError(true)
    } finally {
      setSaving(false)
    }
  }

  if (workspaces === null) {
    return (
      <div className="space-y-6">
        <PageHeader title={t('roles.title')} subtitle={t('roles.subtitle')} />
        {failed ? (
          <Callout tone="danger">{t('roles.error.load')}</Callout>
        ) : (
          <Skeleton className="h-40 w-full" />
        )}
      </div>
    )
  }

  return (
    <div className="space-y-6">
      <PageHeader
        title={t('roles.title')}
        subtitle={t('roles.subtitle')}
        actions={
          <Button
            onClick={() => {
              setFormOpen((v) => !v)
              setSavedName(null)
            }}
            aria-expanded={formOpen}
            aria-controls="roles-create"
            className="gap-2"
            // A list that could not be read is not a list that is empty. Until it loads, offering
            // to add to it invites a write against a state nobody has seen.
            disabled={failed}
          >
            <Plus aria-hidden className="size-4" />
            {t('roles.create.action')}
          </Button>
        }
      />

      <GlassPanel
        as="section"
        radius={24}
        className="p-4 sm:p-5"
        aria-label={t('roles.pick.workspace')}
      >
        <div className="grid gap-4 sm:grid-cols-2">
          <label className="space-y-1">
            <span className="label block">{t('roles.pick.workspace')}</span>
            <select
              className="input w-full"
              value={workspaceId}
              onChange={(e) => setWorkspaceId(e.target.value)}
            >
              {workspaces.map((w) => (
                <option key={w.id} value={w.id}>
                  {w.name}
                </option>
              ))}
            </select>
          </label>
          <label className="space-y-1">
            <span className="label block">{t('roles.pick.actor')}</span>
            <select
              className="input w-full"
              value={actorId}
              onChange={(e) => setActorId(e.target.value)}
              aria-describedby="roles-actor-hint"
            >
              {members.map((m) => (
                <option key={m.id} value={m.id}>
                  {m.displayName || m.email || m.id}
                </option>
              ))}
            </select>
            <span id="roles-actor-hint" className="block text-xs text-faint">
              {t('roles.pick.actorHint')}
            </span>
          </label>
        </div>
      </GlassPanel>

      {savedName && <Callout tone="success">{t('roles.create.done', { name: savedName })}</Callout>}

      {formOpen && !failed && (
        <GlassPanel as="section" id="roles-create" radius={24} className="space-y-4 p-4 sm:p-5">
          <div>
            <h2 className="text-base font-medium">{t('roles.create.heading')}</h2>
            <p className="text-sm text-faint">{t('roles.create.body')}</p>
          </div>
          <div className="grid gap-4 sm:grid-cols-2">
            <TextField
              label={t('roles.field.name')}
              placeholder={t('roles.field.namePlaceholder')}
              value={draft.name}
              onChange={(e) => setDraft({ ...draft, name: e.target.value })}
              error={problem === 'roles.error.name' ? t('roles.error.name') : undefined}
            />
            <label className="space-y-1">
              <span className="label block">{t('roles.field.base')}</span>
              <select
                className="input w-full"
                value={draft.baseRole}
                onChange={(e) => setDraft(withBaseRole(draft, e.target.value as never))}
              >
                {ROLE_CHOICES.map((role) => (
                  <option key={role} value={role}>
                    {t(`roles.builtin.${role}`)}
                  </option>
                ))}
              </select>
            </label>
          </div>

          <fieldset className="space-y-4">
            <legend className="label">{t('roles.capabilities.heading')}</legend>
            <p className="text-xs text-faint">{t('roles.capabilities.hint')}</p>
            {groups.map((group) => (
              <div key={group.area} className="space-y-2">
                <h3 className="text-xs font-medium uppercase tracking-wide text-faint">
                  {t(`roles.area.${group.area}`)}
                </h3>
                <ul className="grid gap-2 sm:grid-cols-2">
                  {group.items.map((item) => (
                    <li key={item.id}>
                      <label className="flex items-start gap-2 rounded-2xl border border-neutral-200 dark:border-white/10 px-3 py-2">
                        <input
                          type="checkbox"
                          className="mt-0.5"
                          checked={draft.capabilities.includes(item.id)}
                          onChange={() => setDraft(toggleCapability(draft, item.id))}
                        />
                        <span className="text-sm">
                          {item.label}
                          <span className="block font-mono text-11 text-faint">{item.id}</span>
                        </span>
                      </label>
                    </li>
                  ))}
                </ul>
              </div>
            ))}
          </fieldset>

          {problem && problem !== 'roles.error.name' && (
            <Callout tone="warning">{t(problem)}</Callout>
          )}
          {serverError && <Callout tone="danger">{t('roles.error.server')}</Callout>}

          <div className="flex justify-end gap-2">
            <Button variant="ghost" onClick={() => setFormOpen(false)}>
              {t('roles.create.cancel')}
            </Button>
            <Button onClick={() => void create()} disabled={!!problem || saving} aria-busy={saving}>
              {saving ? t('roles.create.saving') : t('roles.create.action')}
            </Button>
          </div>
        </GlassPanel>
      )}

      <section className="space-y-3" aria-busy={customRoles === null}>
        <div>
          <h2 className="text-base font-medium">{t('roles.custom.heading')}</h2>
          <p className="text-sm text-faint">{t('roles.custom.body')}</p>
        </div>
        {failed ? (
          // Not the empty state with different words: a failed read says it failed, and offers the
          // one action that can change the answer. "No custom roles yet" claims a fact the page
          // does not have.
          <div className="space-y-3">
            <Callout tone="danger">{t('roles.error.load')}</Callout>
            <Button variant="ghost" onClick={() => void loadRoles()}>
              {t('roles.error.retry')}
            </Button>
          </div>
        ) : customRoles === null ? (
          <Skeleton className="h-24 w-full" />
        ) : customRoles.length === 0 ? (
          <EmptyState
            icon={<UserCog aria-hidden className="size-6" />}
            title={t('roles.custom.empty')}
          >
            {t('roles.custom.emptyBody')}
          </EmptyState>
        ) : (
          <ul className="space-y-2">
            {customRoles.map((role) => {
              const counts = countCapabilities(role)
              const removed = removedFromBase(role)
              return (
                <GlassPanel as="li" key={role.id} radius={16} className="p-3 sm:p-4">
                  <div className="flex flex-wrap items-center gap-x-3 gap-y-1">
                    <span className="text-sm font-medium">{role.name}</span>
                    <Badge>{t(`roles.builtin.${role.baseRole}`)}</Badge>
                    <span className="text-xs text-faint">
                      {t('roles.role.caps', { granted: counts.granted, base: counts.base ?? 0 })}
                    </span>
                  </div>
                  <p className="mt-1 text-xs text-faint">
                    {removed.length === 0
                      ? t('roles.role.none')
                      : t('roles.role.removes', { list: removed.map((r) => r.label).join(', ') })}
                  </p>
                  <p className="mt-1 font-mono text-11 text-faint">
                    {effectiveCapabilities(role).join(' ')}
                  </p>
                </GlassPanel>
              )
            })}
          </ul>
        )}
      </section>

      <section className="space-y-3">
        <div>
          <h2 className="text-base font-medium">{t('roles.builtin.heading')}</h2>
          <p className="text-sm text-faint">{t('roles.builtin.body')}</p>
        </div>
        <ul className="grid gap-3 sm:grid-cols-2">
          {ROLE_CHOICES.map((role) => {
            const summary = builtinSummary(role)
            return (
              <GlassPanel as="li" key={role} radius={16} className="p-3 sm:p-4">
                <div className="flex items-center gap-2">
                  <ShieldCheck aria-hidden className="size-4 text-faint" />
                  <span className="text-sm font-medium">{t(`roles.builtin.${role}`)}</span>
                  <span className="text-xs text-faint">
                    {t('roles.role.capCount', { n: summary.count })}
                  </span>
                </div>
                <ul className="mt-2 flex flex-wrap gap-1">
                  {summary.labels.map((label) => (
                    <li
                      key={label}
                      className="rounded-full border border-neutral-200 dark:border-white/10 px-2 py-0.5 text-11 text-faint"
                    >
                      {label}
                    </li>
                  ))}
                </ul>
              </GlassPanel>
            )
          })}
        </ul>
      </section>
    </div>
  )
}
