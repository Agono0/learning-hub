import { PlatformRefusalPanel } from '@/components/PlatformRefusalPanel'

/**
 * A shell only. The panel carries the questions and their answers; this route exists so the
 * decisions about what this install refuses are reachable by name.
 */
export default function PolicySettingsPage() {
  return (
    <div className="flex w-full flex-col gap-6">
      <PlatformRefusalPanel />
    </div>
  )
}
