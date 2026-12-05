import { PlatformFailurePanel } from '@/components/PlatformFailurePanel'

/**
 * A shell only. The panel carries the questions and their answers; this route exists so the
 * decisions about a failure are reachable by name rather than only from a diagnostics screen.
 */
export default function PlatformFailuresSettingsPage() {
  return (
    <div className="flex w-full flex-col gap-6">
      <PlatformFailurePanel />
    </div>
  )
}
