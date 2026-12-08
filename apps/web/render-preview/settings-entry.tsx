/** RV-3: mount each /settings/* route's own default export, chosen by ?route=<name>. */
import React from 'react'
import { createRoot } from 'react-dom/client'
import { LayoutTree, setHarnessPathname } from './layout-tree'
import { QueryClient, QueryClientProvider } from '@tanstack/react-query'
import { ToastProvider } from '@/ui/Toast'
import About from '../app/settings/about/page'
import Account from '../app/settings/account/page'
import Admin from '../app/settings/admin/page'
import Billing from '../app/settings/billing/page'
import Browser from '../app/settings/browser/page'
import Capture from '../app/settings/capture/page'
import Compliance from '../app/settings/compliance/page'
import Deletions from '../app/settings/deletions/page'
import Developer from '../app/settings/developer/page'
import Device from '../app/settings/device/page'
import Devices from '../app/settings/devices/page'
import Direction from '../app/settings/direction/page'
import LogRedaction from '../app/settings/log-redaction/page'
import Performance from '../app/settings/performance/page'
import PlatformFailures from '../app/settings/platform-failures/page'
import PlatformIntake from '../app/settings/platform-intake/page'
import PlatformRuntime from '../app/settings/platform-runtime/page'
import Policy from '../app/settings/policy/page'
import Privacy from '../app/settings/privacy/page'
import Residency from '../app/settings/residency/page'
import Security from '../app/settings/security/page'
import Shortcuts from '../app/settings/shortcuts/page'
import Support from '../app/settings/support/page'
import Storage from '../app/settings/storage/page'
import SubProcessors from '../app/settings/sub-processors/page'
import Telemetry from '../app/settings/telemetry/page'
import Updates from '../app/settings/updates/page'
import VaultErasure from '../app/settings/vault-erasure/page'
import VaultMetadata from '../app/settings/vault-metadata/page'
import Windows from '../app/settings/windows/page'
import { applyHarnessLocale } from './harness-locale'

const ROUTES: Record<string, React.ComponentType> = {
  about: About,
  account: Account,
  admin: Admin,
  billing: Billing,
  browser: Browser,
  capture: Capture,
  compliance: Compliance,
  deletions: Deletions,
  developer: Developer,
  device: Device,
  devices: Devices,
  direction: Direction,
  'log-redaction': LogRedaction,
  performance: Performance,
  'platform-failures': PlatformFailures,
  'platform-intake': PlatformIntake,
  'platform-runtime': PlatformRuntime,
  policy: Policy,
  privacy: Privacy,
  residency: Residency,
  security: Security,
  shortcuts: Shortcuts,
  storage: Storage,
  'sub-processors': SubProcessors,
  support: Support,
  telemetry: Telemetry,
  updates: Updates,
  'vault-erasure': VaultErasure,
  'vault-metadata': VaultMetadata,
  windows: Windows,
}

const params = new URLSearchParams(location.search)
const Page = ROUTES[params.get('route') ?? ''] ?? (() => <p>unknown route</p>)
applyHarnessLocale()
// AppShell's content box (docs/render-verification.md): the page is judged inside it.
// The route this entry stands in for, so the shell highlights it (#8002).
setHarnessPathname('/settings/about')
createRoot(document.getElementById('root') as HTMLElement).render(
  <LayoutTree>
    <QueryClientProvider client={new QueryClient({ defaultOptions: { queries: { retry: false } } })}>
      <ToastProvider>
        <div className="mx-auto max-w-6xl px-4 py-4 sm:px-6 sm:py-6">
          <Page />
        </div>
      </ToastProvider>
    </QueryClientProvider>
  </LayoutTree>,
)
