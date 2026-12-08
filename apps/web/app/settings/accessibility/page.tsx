'use client'

/**
 * /settings/accessibility — the accessibility settings home (DPT-001).
 *
 * The five groups come from `core/discover/home` over the registry. Each group lists its rows, each
 * with its effect line and follow/override wording, and has its own reset. Quick access and the
 * profiles panel sit above the groups, and the state shell (announce, undo, restore, revert, sync)
 * is mounted here as it is on the main settings page.
 *
 * A reset shows what it will change before it writes: the list is built from `resetGroup`'s own
 * values, so the preview cannot promise a default the write does not set, and a group already at its
 * defaults says so instead of going through the write path for nothing (A11-004).
 */
import React, { useMemo, useState } from 'react'
import { SETTINGS_REGISTRY } from '@learning-hub/core/settings/registry'
import { buildA11yHome, resetGroup, type A11yGroup } from '@learning-hub/core/discover/home'
import { sameValue } from '@learning-hub/core/discover/explain'
import { PageHeader } from '@/ui/PageHeader'
import { RegistryRow } from '@/components/settings/RegistryRow'
import { QuickAccessPanel } from '@/components/settings/QuickAccessPanel'
import { ProfilesPanel } from '@/components/settings/ProfilesPanel'
import { SettingsStateShell } from '@/components/settings/SettingsStateShell'
import { Button } from '@/ui/Button'
import { readStoredSetting, writeStoredSetting } from '@/lib/settings-store'
import { useAppTranslator } from '@/lib/use-app-translator'
import { GlassPanel } from '@/components/ui/glass-panel'

export default function AccessibilitySettingsPage() {
  const { t } = useAppTranslator()
  const sections = useMemo(() => buildA11yHome(SETTINGS_REGISTRY), [])
  // Which group the last reset changed, what it says, and which generation of the sentence this is.
  //
  // The region itself is mounted with the page and is never replaced. A live region inserted at the
  // same moment as its text is announced by some readers and silently dropped by others (VoiceOver
  // in particular treats the text as the region's initial content, not as a change), so the node has
  // to be in the document first and the sentence goes inside it.
  //
  // The same sentence twice is still not a change: a second reset of an unchanged group writes
  // identical text, the DOM does not move, and the reader hears nothing. So each press puts a new
  // child inside the region, which is a real insertion inside a region that was already there - the
  // same reason react-aria's announcer appends a node per message instead of rewriting one.
  const [status, setStatus] = useState<{
    group: A11yGroup
    text: string
    generation: number
  } | null>(null)

  // What a press would change, held between the press and its confirmation. The list comes from the
  // same call the write makes, which is the only way the preview and the write cannot disagree:
  // `a11y/settings.ts` keeps its own fallbacks for the toggle engine, and those are not these values.
  const [pending, setPending] = useState<{
    group: A11yGroup
    changes: { id: string; labelKey: string }[]
  } | null>(null)

  /** The settings a reset of `group` would move, with the label each row already carries. */
  const planFor = (group: A11yGroup) => {
    const changes: { id: string; labelKey: string }[] = []
    for (const [id, value] of Object.entries(resetGroup(SETTINGS_REGISTRY, group))) {
      if (sameValue(readStoredSetting(id), value)) continue
      changes.push({ id, labelKey: SETTINGS_REGISTRY.get(id)?.labelKey ?? id })
    }
    return changes
  }

  /**
   * A press lists the plan before it writes. A group already at its defaults has nothing to list and
   * nothing to write, so it says that rather than walking the write path for zero changes.
   */
  const askReset = (group: A11yGroup) => {
    const changes = planFor(group)
    if (changes.length === 0) {
      setPending(null)
      setStatus((previous) => ({
        group,
        text: t('s6a.home.groupResetNothing', { group: t(`a11y.group.${group}`) }),
        generation: (previous?.generation ?? 0) + 1,
      }))
      return
    }
    setPending({ group, changes })
  }

  const reset = (group: A11yGroup) => {
    let changed = 0
    for (const [id, value] of Object.entries(resetGroup(SETTINGS_REGISTRY, group))) {
      if (sameValue(readStoredSetting(id), value)) continue
      // The status line below says how many settings this reset changed, so the writes do not ask
      // the shell to announce each row as well: one action, one sentence.
      if (writeStoredSetting(id, value, { announce: false })) changed += 1
    }
    const text = t('s6a.home.groupResetDone', { count: changed, group: t(`a11y.group.${group}`) })
    setPending(null)
    setStatus((previous) => ({
      group,
      text,
      generation: (previous?.generation ?? 0) + 1,
    }))
  }

  return (
    <div className="w-full space-y-5">
      <PageHeader title={t('a11y.home.title')} subtitle={t('a11y.home.intro')} />
      <SettingsStateShell />
      <QuickAccessPanel />
      <ProfilesPanel />
      {sections.map((section) => {
        const active = status && status.group === section.group ? status : null
        return (
          <GlassPanel
            as="section"
            key={section.group}
            id={`a11y-${section.group}`}
            aria-labelledby={`a11y-${section.group}-title`}
            radius={18}
            className="p-4 scroll-mt-24 space-y-4"
          >
            <div className="flex items-center justify-between gap-3">
              <h2 id={`a11y-${section.group}-title`} className="text-base font-semibold">
                {t(section.titleKey)}
              </h2>
              <Button variant="ghost" onClick={() => askReset(section.group)}>
                {t('s6a.home.groupReset', { group: t(section.titleKey) })}
              </Button>
            </div>
            {section.settings.length === 0 ? (
              <p className="text-sm text-tertiary">{t('s6a.home.empty')}</p>
            ) : (
              section.settings.map((def) => <RegistryRow key={def.id} id={def.id} />)
            )}
            {pending && pending.group === section.group ? (
              <div
                data-a11y-reset-plan=""
                className="rounded-xl border border-neutral-300 p-3 dark:border-(--hub-border)"
              >
                <p className="text-sm font-medium">
                  {t('s6a.home.groupResetPlanTitle', { count: pending.changes.length })}
                </p>
                <ul className="mt-1 list-disc space-y-1 ps-5 text-sm text-secondary">
                  {pending.changes.map((change) => (
                    <li key={change.id}>{t(change.labelKey)}</li>
                  ))}
                </ul>
                <div className="mt-3 flex flex-wrap gap-2">
                  <Button onClick={() => reset(section.group)}>
                    {t('s6a.home.groupResetConfirm', { count: pending.changes.length })}
                  </Button>
                  <Button variant="ghost" onClick={() => setPending(null)}>
                    {t('s6a.home.groupResetCancel')}
                  </Button>
                </div>
              </div>
            ) : null}
            {/*
              Mounted for every group, before anything has been reset, so the region is registered
              with the reader. The sentence belongs to the group it changed, where the press
              happened, and it is read as well as seen: the reset is the only voice for a burst of
              quiet writes.
            */}
            <p
              role="status"
              data-a11y-home-status={active ? '' : undefined}
              className={active ? 'text-sm text-secondary' : 'sr-only'}
            >
              {active ? <span key={active.generation}>{active.text}</span> : null}
            </p>
          </GlassPanel>
        )
      })}
    </div>
  )
}
