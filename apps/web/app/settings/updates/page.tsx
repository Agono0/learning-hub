import { PlatformUpdatePanel } from '@/components/PlatformUpdatePanel'
import { ReleaseReadinessPanel } from '@/components/ReleaseReadinessPanel'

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
