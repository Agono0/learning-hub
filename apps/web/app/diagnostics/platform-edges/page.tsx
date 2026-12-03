import { PlatformEdgeReport } from '@/components/diagnostics/PlatformEdgeReport'

/**
 * `/diagnostics/platform-edges` — the device matrix, read from the rule modules that decide it.
 *
 * The page is a thin shell: the report, its find control and the permission filter live in the
 * component, and every verdict in it comes from `@learning-hub/core/platform-edge-report`.
 */
export default function PlatformEdgesPage() {
  return <PlatformEdgeReport />
}
