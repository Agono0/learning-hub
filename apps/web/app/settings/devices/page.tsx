import { DiscoveryPanel } from '@/components/DiscoveryPanel'
import { PairedDevicesPanel } from '@/components/PairedDevicesPanel'

export default function PairedDevicesSettingsPage() {
  return (
    <main className="mx-auto flex w-full max-w-3xl flex-col gap-6 p-6">
      <PairedDevicesPanel />
      <DiscoveryPanel />
    </main>
  )
}
