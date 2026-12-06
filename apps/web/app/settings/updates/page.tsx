'use client'

import dynamic from 'next/dynamic'

// Both panels read settings through the settings store, which carries the settings registry and
// its schema library with it. Each panel is its own chunk, so the first load of this route does
// not fetch the settings chain before it paints (#2294).
const PlatformUpdatePanel = dynamic(
  () => import('@/components/PlatformUpdatePanel').then((m) => m.PlatformUpdatePanel),
  { ssr: false },
)
const ReleaseReadinessPanel = dynamic(
  () => import('@/components/ReleaseReadinessPanel').then((m) => m.ReleaseReadinessPanel),
  { ssr: false },
)

/**
 * A shell only. The panels carry the questions and their answers; this route exists so the
 * decisions about an update, and the checks a release has to pass, are reachable by name rather
 * than only from a release note.
 */
export default function UpdatesSettingsPage() {
  return (
    <div className="flex w-full flex-col gap-6">
      <PlatformUpdatePanel />
      <ReleaseReadinessPanel />
    </div>
  )
}
