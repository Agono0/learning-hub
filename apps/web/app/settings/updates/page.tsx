import { PlatformUpdatePanel } from '@/components/PlatformUpdatePanel'

/**
 * A shell only. The panel carries the questions and their answers; this route exists so the
 * decisions about an update are reachable by name rather than only from a release note.
 */
export default function UpdatesSettingsPage() {
  return (
    <div className="mx-auto flex w-full max-w-3xl flex-col gap-6 p-6">
      <PlatformUpdatePanel />
    </div>
  )
}
