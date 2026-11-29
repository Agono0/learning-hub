import { defineConfig } from '@playwright/test'
import base from './playwright.config'

/** Fixture routes stay development-only. This lane never consumes a production bundle. */
export default defineConfig({
  ...base,
  testMatch: ['**/accessibility-controls.spec.ts', '**/accessibility-overlays.spec.ts'],
  testIgnore: [],
})
