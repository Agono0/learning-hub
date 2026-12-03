import { DiscoveryPanel } from '@/components/DiscoveryPanel'
import { PlatformDevicePanel } from '@/components/PlatformDevicePanel'
import { PairedDevicesPanel } from '@/components/PairedDevicesPanel'

export default function PairedDevicesSettingsPage() {
  return (
    <div className="mx-auto flex w-full max-w-3xl flex-col gap-6 p-6">
      <PairedDevicesPanel />
      <PlatformDevicePanel />
      <DiscoveryPanel />
    </div>
  )
}
