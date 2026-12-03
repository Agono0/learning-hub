import { PlatformDirectionPanel } from '@/components/PlatformDirectionPanel'

/**
 * A shell only. The panel carries the questions and their answers; this route exists so the
 * decisions about a right-to-left interface are reachable by name.
 */
export default function DirectionSettingsPage() {
  return (
    <div className="mx-auto flex w-full max-w-3xl flex-col gap-6 p-6">
      <PlatformDirectionPanel />
    </div>
  )
}
