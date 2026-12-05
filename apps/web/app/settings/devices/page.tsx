import { DiscoveryPanel } from '@/components/DiscoveryPanel'
import { PlatformDeviceFactsPanel } from '@/components/PlatformDeviceFactsPanel'
import { PairedDevicesPanel } from '@/components/PairedDevicesPanel'

export default function PairedDevicesSettingsPage() {
  return (
    <div className="flex w-full flex-col gap-6">
      <PairedDevicesPanel />
      <PlatformDeviceFactsPanel />
      <DiscoveryPanel />
    </div>
  )
}
