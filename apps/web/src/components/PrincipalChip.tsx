'use client'

/**
 * The state chip for a principal (spec 11 PRM-108).
 *
 * A chip is shown INSTEAD of a role whenever the state is what removes
 * access: a pending invitee and a suspended or deleted account cannot read a
 * page whatever role they carry, so showing "editor" beside them would be a
 * lie the members table and the share dialog both repeat. Each state has one
 * tone and one translated word, and the chip keeps a fixed height so Arabic,
 * which sets a taller line, does not change the row rhythm.
 */
import type { PrincipalState } from '@learning-hub/core/workspace'
import { useStoredSetting } from '@/lib/settings-store'
import { useAppTranslator } from '@/lib/use-app-translator'
import '@/ui/lane-catalogs/subsets/src-components--l5e-principals'

/** One tone per state, from the theme's own semantic tokens. */
const TONE: Record<PrincipalState, string> = {
  active: 'bg-neutral-100 dark:bg-hub-panel-2 text-body border-neutral-200 dark:border-hub-border',
  pending:
    'bg-neutral-100 dark:bg-hub-panel-2 text-tertiary border-neutral-200 dark:border-hub-border',
  suspended: 'bg-amber-500/15 text-status-warning-text border-hub-border',
  deleted:
    'bg-neutral-100 dark:bg-hub-panel-2 text-faint border-neutral-200 dark:border-hub-border',
}

export function PrincipalChip({
  state,
  title,
}: {
  state: PrincipalState
  /** The tooltip line that says what access remains. */
  title?: string
}) {
  const locale = useStoredSetting<string>('language.locale')
  const { t } = useAppTranslator(locale)
  return (
    <span
      data-principal-state={state}
      title={title ?? t(`principal.state.${state}.help`)}
      className={`inline-flex h-[22px] items-center whitespace-nowrap rounded-full border px-2 text-xs leading-[22px] ${TONE[state]}`}
    >
      {t(`principal.state.${state}`)}
    </span>
  )
}
