import { PlatformEdgeReport } from '@/components/diagnostics/PlatformEdgeReport'

/**
 * `/diagnostics/platform-edges` — the device matrix, read from the rule modules that decide it.
 *
 * The page is a thin shell: the report, its find control and the row ids live in the component, and
 * every verdict in it comes from `@learning-hub/core/platform-report` — the same engine
 * `/settings/device` renders, so the two screens cannot disagree about a rule.
 */
export default function PlatformEdgesPage() {
  return <PlatformEdgeReport />
}
