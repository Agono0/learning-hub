import { PlatformSurfacePanel } from '@/components/PlatformSurfacePanel'

/**
 * A shell only. The panel carries the questions and their answers; this route exists so the
 * decisions about a screen and a window are reachable by name.
 */
export default function WindowsSettingsPage() {
  return (
    <div className="mx-auto flex w-full max-w-3xl flex-col gap-6 p-6">
      <PlatformSurfacePanel />
    </div>
  )
}
