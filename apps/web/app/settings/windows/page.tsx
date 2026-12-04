import { PlatformSurfacePanel } from '@/components/PlatformSurfacePanel'

/**
 * A shell only. The panel carries the questions and their answers; this route exists so the
 * decisions about a screen and a window are reachable by name.
 */
export default function WindowsSettingsPage() {
  return (
    <div className="flex w-full flex-col gap-6">
      <PlatformSurfacePanel />
    </div>
  )
}
