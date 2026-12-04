// Local override: this box has no Playwright-managed browser, so drive the system Chrome.
import base from './playwright.config'

export default {
  ...base,
  projects: [{ name: 'chromium', use: { ...(base.projects?.[0]?.use ?? {}), channel: 'chrome' } }],
}
