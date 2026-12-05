import { PlatformRuntimeSettings } from '@/components/PlatformRuntimeSettings'
import { RED_PROOF_PADDING } from './red-proof-padding'

/**
 * A shell only. The panels live behind `next/dynamic` in PlatformRuntimeSettings so their graphs
 * stay out of this route's eager reach; see that file for why.
 */
export default function PlatformRuntimeSettingsPage() {
  return <PlatformRuntimeSettings data-red-proof={RED_PROOF_PADDING.length} />
}
