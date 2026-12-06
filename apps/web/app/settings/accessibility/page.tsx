'use client'

/**
 * /settings/accessibility — the accessibility settings home (DPT-001).
 *
 * The five groups come from `core/discover/home` over the registry. Each group lists its rows, each
 * with its effect line and follow/override wording, and has its own reset. Quick access and the
 * profiles panel sit above the groups, and the state shell (announce, undo, restore, revert, sync)
 * is mounted here as it is on the main settings page.
 */
import React, { useMemo, useState } from 'react'
import { SETTINGS_REGISTRY } from '@learning-hub/core/settings/registry'
import { buildA11yHome, resetGroup, type A11yGroup } from '@learning-hub/core/discover/home'
import { sameValue } from '@learning-hub/core/discover/explain'
import { PageHeader } from '@/ui'
import { RegistryRow } from '@/components/settings/RegistryRow'
import { QuickAccessPanel } from '@/components/settings/QuickAccessPanel'
import { ProfilesPanel } from '@/components/settings/ProfilesPanel'
import { SettingsStateShell } from '@/components/settings/SettingsStateShell'
import { Button } from '@/ui'
import { readStoredSetting, writeStoredSetting } from '@/lib/settings-store'
import { useAppTranslator } from '@/lib/use-app-translator'

export default function AccessibilitySettingsPage() {
  const { t } = useAppTranslator()
  const sections = useMemo(() => buildA11yHome(SETTINGS_REGISTRY), [])
  // Which group the last reset changed, what it says, and which generation of the sentence this is.
  // A region announces a change, and the same sentence written twice is not one: the second reset of
  // an unchanged group produces the same text, the DOM does not change, and the reader hears nothing.
  // Bumping the generation remounts the region, so a repeat is a new node with the sentence in it -
  // the same reason react-aria's announcer appends a node per message instead of rewriting one.
  const [status, setStatus] = useState<{
    group: A11yGroup
    text: string
    generation: number
  } | null>(null)

  const reset = (group: A11yGroup) => {
    let changed = 0
    for (const [id, value] of Object.entries(resetGroup(SETTINGS_REGISTRY, group))) {
      if (sameValue(readStoredSetting(id), value)) continue
      // The status line below says how many settings this reset changed, so the writes do not ask
      // the shell to announce each row as well: one action, one sentence.
      if (writeStoredSetting(id, value, { announce: false })) changed += 1
    }
    const text = t('s6a.home.groupResetDone', { count: changed, group: t(`a11y.group.${group}`) })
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
      {sections.map((section) => (
        <section
          key={section.group}
          id={`a11y-${section.group}`}
          aria-labelledby={`a11y-${section.group}-title`}
          className="panel scroll-mt-24 space-y-4"
        >
          <div className="flex items-center justify-between gap-3">
            <h2 id={`a11y-${section.group}-title`} className="text-base font-semibold">
              {t(section.titleKey)}
            </h2>
            <Button variant="ghost" onClick={() => reset(section.group)}>
              {t('s6a.home.groupReset', { group: t(section.titleKey) })}
            </Button>
          </div>
          {section.settings.length === 0 ? (
            <p className="text-sm text-tertiary">{t('s6a.home.empty')}</p>
          ) : (
            section.settings.map((def) => <RegistryRow key={def.id} id={def.id} />)
          )}
          {status && status.group === section.group ? (
            // The sentence belongs to the group it changed, where the press happened, and it is
            // read as well as seen: the reset is the only voice for a burst of quiet writes.
            <p
              key={`${section.group}-${status.generation}`}
              role="status"
              data-a11y-home-status
              className="text-sm text-secondary"
            >
              {status.text}
            </p>
          ) : null}
        </section>
      ))}
    </div>
  )
}
