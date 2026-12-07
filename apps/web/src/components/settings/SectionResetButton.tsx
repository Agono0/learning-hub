'use client'

/**
 * Reset a settings section to its registry defaults (SET-005).
 *
 * The confirm is built from a computed plan, not a guess: it names how many
 * settings change and which rows they are, each with the value it has now and
 * the value it goes back to. A section already at its defaults renders no
 * button at all, because a control that does nothing teaches people to
 * distrust the ones that do.
 */
import React, { useEffect, useState } from 'react'
import { RotateCcw } from 'lucide-react'
import { SETTINGS_REGISTRY, type SettingsSection } from '@learning-hub/core/settings/registry'
import { sectionResetPlan } from '@learning-hub/core/settings/reset'
import type { ResetPlan } from '@learning-hub/core/settings/reset'
import { Button, Modal } from '@/ui'
import {
  SETTINGS_CHANGED_EVENT,
  readStoredSetting,
  useStoredSetting,
  writeStoredSetting,
} from '@/lib/settings-store'
import { useAppTranslator } from '@/lib/use-app-translator'
import './settings-lane-catalogs'

type T = (key: string, params?: Record<string, string | number>) => string

const EMPTY = (section: SettingsSection): ResetPlan => ({ section, entries: [], count: 0 })

/** What resetting this section would change right now. */
export function planForSection(section: SettingsSection): ResetPlan {
  return sectionResetPlan(SETTINGS_REGISTRY, section, (def) => readStoredSetting(def.id))
}

/** Applies a plan; returns how many settings took the new value. */
export function applyPlan(plan: ResetPlan): number {
  let written = 0
  for (const entry of plan.entries) {
    if (writeStoredSetting(entry.id, entry.to)) written += 1
  }
  return written
}

/** The presentational half, so the confirm can be tested without a DOM. */
export function SectionResetView({
  plan,
  t,
  open,
  onOpen,
  onClose,
  onConfirm,
}: {
  plan: ResetPlan
  t: T
  open: boolean
  onOpen: () => void
  onClose: () => void
  onConfirm: () => void
}) {
  if (plan.count === 0) return null
  return (
    <>
      <Button
        variant="ghost"
        icon={<RotateCcw aria-hidden className="h-3.5 w-3.5" />}
        onClick={onOpen}
      >
        {t('l11b.sectionReset.action')}
      </Button>
      <Modal
        open={open}
        onClose={onClose}
        title={t('l11b.sectionReset.title')}
        description={t('l11b.sectionReset.body', { count: plan.count })}
        closeLabel={t('l11b.sectionReset.cancel')}
        footer={
          <>
            <Button variant="ghost" onClick={onClose}>
              {t('l11b.sectionReset.cancel')}
            </Button>
            <Button onClick={onConfirm}>{t('l11b.sectionReset.confirm')}</Button>
          </>
        }
      >
        <ul className="space-y-1.5 text-sm">
          {plan.entries.map((entry) => (
            <li key={entry.id} className="flex items-baseline justify-between gap-3">
              <span className="text-body">{t(entry.labelKey)}</span>
              <span className="shrink-0 font-mono text-xs text-tertiary">
                {String(entry.from)} → {String(entry.to)}
              </span>
            </li>
          ))}
        </ul>
      </Modal>
    </>
  )
}

export function SectionResetButton({ section }: { section: SettingsSection }) {
  const locale = useStoredSetting<string>('language.locale')
  const { t } = useAppTranslator(locale)
  // Start empty and measure after mount: reading storage during render would
  // make the server and client markup disagree.
  const [plan, setPlan] = useState<ResetPlan>(() => EMPTY(section))
  const [open, setOpen] = useState(false)

  useEffect(() => {
    const sync = () => setPlan(planForSection(section))
    sync()
    window.addEventListener(SETTINGS_CHANGED_EVENT, sync)
    return () => window.removeEventListener(SETTINGS_CHANGED_EVENT, sync)
  }, [section])

  const confirm = () => {
    applyPlan(plan)
    setOpen(false)
    setPlan(planForSection(section))
  }

  return (
    <SectionResetView
      plan={plan}
      t={t}
      open={open}
      onOpen={() => setOpen(true)}
      onClose={() => setOpen(false)}
      onConfirm={confirm}
    />
  )
}
