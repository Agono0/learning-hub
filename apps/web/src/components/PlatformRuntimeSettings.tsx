'use client'

/**
 * Settings > Platform runtime: the three panels, each in its own chunk.
 *
 * The route is a thin shell on purpose. Each panel below is a real client surface that reaches the
 * platform rules, the transport and the offline queue, and those graphs are large (about 4.2 MB of
 * `@learning-hub/core` between them). Imported statically, all of that landed in the route's eager
 * reach, which is what `check:route-bytes` measures: the route went from 137 KB on main to ~5.7 MB
 * when the capability and runtime panels were added to it in 804cd89a8, before this file existed.
 * A `next/dynamic` boundary per panel keeps each graph out of the first load and loads it when the
 * screen is actually opened. Nothing about the panels' behaviour changes.
 */
import dynamic from 'next/dynamic'
import { Skeleton } from '@/ui/Feedback'

const loading = () => <Skeleton className="h-40" />

const PlatformRuntimePanel = dynamic(
  () => import('@/components/PlatformRuntimePanel').then((m) => m.PlatformRuntimePanel),
  { ssr: false, loading },
)

const PlatformCapabilitiesPanel = dynamic(
  () => import('@/components/PlatformCapabilitiesPanel').then((m) => m.PlatformCapabilitiesPanel),
  { ssr: false, loading },
)

const PlatformRuntimeSurfacePanel = dynamic(
  () =>
    import('@/components/PlatformRuntimeSurfacePanel').then((m) => m.PlatformRuntimeSurfacePanel),
  { ssr: false, loading },
)

export function PlatformRuntimeSettings() {
  return (
    <div className="space-y-6">
      <PlatformRuntimePanel />
      <PlatformCapabilitiesPanel />
      <PlatformRuntimeSurfacePanel />
    </div>
  )
}
