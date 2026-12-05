'use client'

/**
 * /settings/accessibility — the accessibility settings home (DPT-001).
 *
 * The five groups come from `core/discover/home` over the registry. Each group lists its rows, each
 * with its effect line and follow/override wording, and has its own reset. Quick access and the
 * profiles panel sit above the groups, and the state shell (announce, undo, restore, revert, sync)
 * is mounted here as it is on the main settings page.
 */
import React, { useMemo, useRef, useState } from 'react'
import { SETTINGS_REGISTRY } from '@learning-hub/core'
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
  /**
   * The last reset, and a counter so a second reset of the same group is a new element: a live
   * region that is re-created is announced, one whose text never changes is not.
   */
  const [status, setStatus] = useState<{ group: A11yGroup; message: string; seq: number } | null>(
    null,
  )
  const seq = useRef(0)

  const reset = (group: A11yGroup) => {
    let changed = 0
    for (const [id, value] of Object.entries(resetGroup(SETTINGS_REGISTRY, group))) {
      if (sameValue(readStoredSetting(id), value)) continue
      // Quietly: the line under this group's heading is what says the reset happened, once, with the
      // count. The shell announces a write at a time, so twenty rows would be twenty sentences.
      if (writeStoredSetting(id, value, { quiet: true })) changed += 1
    }
    seq.current += 1
    setStatus({
      group,
      seq: seq.current,
      message: t('s6a.home.groupResetDone', { count: changed, group: t(`a11y.group.${group}`) }),
    })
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
          {status?.group === section.group ? (
            <p
              key={status.seq}
              role="status"
              data-a11y-home-status
              className="text-sm text-secondary"
            >
              {status.message}
            </p>
          ) : null}
          {section.settings.length === 0 ? (
            <p className="text-sm text-tertiary">{t('s6a.home.empty')}</p>
          ) : (
            section.settings.map((def) => <RegistryRow key={def.id} id={def.id} />)
          )}
        </section>
      ))}
    </div>
  )
}
