/** S39 (all /settings/* routes since the shared layout work) with populated stub answers, in English or Arabic (?lang=ar). */
import React from 'react'
import { createRoot } from 'react-dom/client'
import { LayoutTree, setHarnessPathname } from './layout-tree'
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
import { SettingsColumn } from '../app/settings/settings-column'
import { ensureCatalog } from '@learning-hub/core/i18n/catalogs/registry'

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
const ar = params.get('lang') === 'ar'
document.documentElement.lang = ar ? 'ar' : 'en'
document.documentElement.dir = ar ? 'rtl' : 'ltr'
// The app loads the Arabic chunk on demand (LocaleBootstrap); do the same before the first paint.
void (ar ? ensureCatalog('ar') : Promise.resolve(true)).then(() =>
  // The route this entry stands in for, so the shell highlights it (#8002).
  setHarnessPathname('/settings/about') &&
  createRoot(document.getElementById('root') as HTMLElement).render(
    <LayoutTree>
      <ToastProvider>
        <div className="mx-auto max-w-6xl px-4 py-4 sm:px-6 sm:py-6">
          <SettingsColumn>
            <Page />
          </SettingsColumn>
        </div>
      </ToastProvider>
    </LayoutTree>,
  ),
)
