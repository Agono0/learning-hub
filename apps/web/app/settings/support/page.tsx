'use client'

import { SupportPanel } from '@/components/SupportPanel'
import { useStoredSetting } from '@/lib/settings-store'

/**
 * Help and support. A shell only: the panel carries the checks, the files and the rules, so the
 * screen is reachable by name (/settings/support) and not only from a diagnostics page.
 */
export default function SupportSettingsPage() {
  const locale = useStoredSetting<string>('language.locale')
  return (
    <div className="mx-auto flex w-full max-w-3xl flex-col gap-6 p-6">
      <SupportPanel locale={locale} />
    </div>
  )
}
