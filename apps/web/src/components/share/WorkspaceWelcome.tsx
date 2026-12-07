'use client'

/**
 * The first screen inside someone else's workspace (spec 09.12, COL-151).
 *
 * Pure: the facts and the plan in, markup out, so the render test can put both locales through
 * `react-dom/server`. It states whose workspace this is, what the member's role allows before they
 * discover it by a refused action, what the workspace sees about them, and a three-item checklist
 * that can be dismissed in one click and never comes back.
 *
 * There is no modal tour and no page opens automatically (rules 1, 2 and 6): the screen is a page, and
 * choosing what to open is the member's.
 */
import React from 'react'
import { Badge, Button, Panel } from '@/ui'
import type { FirstEntryPlan } from '@learning-hub/core/workspace-onboarding'
import type { Translator } from '@learning-hub/core/i18n'
import { useAppTranslator } from '@/lib/use-app-translator'

const BUILT_IN_ROLES = new Set([
  'owner',
  'admin',
  'editor',
  'member',
  'commenter',
  'viewer',
  'guest',
  'teacher',
  'assistant',
])

/**
 * A built-in role name in the reader's language; a custom role name is shown as stored.
 *
 * `Translator` is the object a surface receives (locale, dir, t, has); what this function needs is
 * the one callable it uses, so it takes Translator['t']. Declaring it as Translator and then calling
 * it is the error this fixes.
 */
function memberRoleLabel(t: Translator['t'], role: string): string {
  const name = role.trim().toLowerCase()
  return BUILT_IN_ROLES.has(name) ? t(`workspaceWelcome.memberRole.${name}`) : role
}

export interface WorkspaceWelcomeView {
  workspaceId: string
  workspaceName: string
  inviterName: string
  role: string
  member: {
    id: string
    displayName: string
    role: string
    state: string
    onboardedAt: string | null
  } | null
  members: { displayName: string; role: string }[]
  checklistDismissed: boolean
  aiEnabled: boolean | null
  attachmentsShared: boolean | null
}

export function WorkspaceWelcome({
  view,
  plan,
  locale,
  onDismiss,
}: {
  view: WorkspaceWelcomeView
  plan: FirstEntryPlan
  locale?: string | null
  onDismiss?: () => void
}) {
  const { t, dir } = useAppTranslator(locale ?? undefined)
  return (
    <div dir={dir} className="mx-auto max-w-xl space-y-4 p-4" data-testid="workspace-welcome">
      <a
        href="#workspace-welcome-content"
        className="sr-only focus:not-sr-only focus:rounded focus:bg-neutral-100 focus:px-2 focus:py-1 focus:text-sm"
      >
        {t('workspaceWelcome.skipToContent')}
      </a>
      <header className="space-y-1">
        <h1 className="text-xl font-semibold" dir="auto">
          {t('workspaceWelcome.title', { workspace: view.workspaceName })}
        </h1>
        <p className="text-sm text-secondary" dir="auto">
          {t('workspaceWelcome.invitedBy', {
            inviter: view.inviterName,
            role: memberRoleLabel(t, view.member?.role ?? view.role),
          })}
        </p>
      </header>

      <div id="workspace-welcome-content" className="space-y-4">
        <Panel title={t('workspaceWelcome.members')}>
          <p className="text-sm" data-testid="workspace-welcome-role">
            {t(plan.roleLine)}
          </p>
          {plan.statements.map((key) => (
            <p key={key} className="text-xs text-secondary">
              {t(key)}
            </p>
          ))}
          {plan.showMemberList ? (
            <ul className="flex flex-wrap gap-1.5">
              {view.members.map((m) => (
                <li key={`${m.displayName}-${m.role}`}>
                  <Badge tone="neutral">
                    <span dir="auto">{m.displayName}</span>
                    <span className="text-tertiary"> · {memberRoleLabel(t, m.role)}</span>
                  </Badge>
                </li>
              ))}
            </ul>
          ) : null}
        </Panel>

        {plan.showChecklist ? (
          <Panel
            title={t('workspaceWelcome.checklist.title')}
            actions={
              onDismiss ? (
                <Button variant="ghost" size="sm" onClick={onDismiss}>
                  {t('workspaceWelcome.dismiss')}
                </Button>
              ) : null
            }
          >
            <ol className="space-y-1 text-sm">
              {['open', 'comment', 'invite-nobody'].map((id) => (
                <li key={id}>
                  {t(`workspaceWelcome.checklist.${id === 'invite-nobody' ? 'inviteNobody' : id}`)}
                </li>
              ))}
            </ol>
            <p className="text-xs text-tertiary">{t('workspaceWelcome.dismissNote')}</p>
          </Panel>
        ) : null}
      </div>
    </div>
  )
}
