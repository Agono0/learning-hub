import { PlatformBrowserPanel } from '@/components/PlatformBrowserPanel'

/**
 * A shell only. The panel carries the questions and their answers; this route exists so the
 * decisions about the browser install and the extension are reachable by name.
 */
export default function BrowserSettingsPage() {
  return (
    <div className="flex w-full flex-col gap-6">
      <PlatformBrowserPanel />
    </div>
  )
}
