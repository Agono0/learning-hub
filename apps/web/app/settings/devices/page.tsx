import { DiscoveryPanel } from '@/components/DiscoveryPanel'
import { PlatformDeviceFactsPanel } from '@/components/PlatformDeviceFactsPanel'
import { PairedDevicesPanel } from '@/components/PairedDevicesPanel'

export default function PairedDevicesSettingsPage() {
  return (
    <div className="mx-auto flex w-full max-w-3xl flex-col gap-6 p-6">
      <PairedDevicesPanel />
      <PlatformDeviceFactsPanel />
      <DiscoveryPanel />
    </div>
  )
}
