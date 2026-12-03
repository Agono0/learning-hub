import { PlatformCapabilitiesPanel } from '@/components/PlatformCapabilitiesPanel'
import { PlatformRuntimePanel } from '@/components/PlatformRuntimePanel'
import { PlatformRuntimeSurfacePanel } from '@/components/PlatformRuntimeSurfacePanel'

export default function PlatformRuntimeSettingsPage() {
  return (
    <div className="space-y-6">
      <PlatformRuntimePanel />
      <PlatformCapabilitiesPanel />
      <PlatformRuntimeSurfacePanel />
    </div>
  )
}
