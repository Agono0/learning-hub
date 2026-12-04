import { existsSync, readFileSync } from 'node:fs'
import { dirname, join } from 'node:path'
import { fileURLToPath } from 'node:url'
import { describe, expect, it } from 'vitest'

/**
 * S56: personal API tokens authenticated nothing, so the whole system is gone. These fail if the
 * route, its handlers, the registry lines, the studio or a caller comes back. `api_keys` is the real
 * credential system and is covered by its own tests; nothing here touches it.
 */
const WEB = join(dirname(fileURLToPath(import.meta.url)), '..')
const read = (path: string) => readFileSync(join(WEB, path), 'utf8')

describe('/api/workspace/tokens is gone', () => {
  it('has no route file and no handler file', () => {
    for (const dir of [
      'app/api/workspace/tokens',
      'src/server/handlers/workspace/tokens',
      'src/components/DeveloperTokensStudio.tsx',
      'src/lib/api-tokens-controller.ts',
    ]) {
      expect(existsSync(join(WEB, dir)), dir).toBe(false)
    }
  })

  it('is not in the handlers registry, so the path answers as an unknown route', () => {
    const registry = read('src/hub/handlers-registry.ts')
    expect(registry).not.toMatch(/workspace\/tokens/)
    expect(registry).not.toMatch(/WorkspaceTokens/)
  })

  it('is not a declared route in the access fixture', () => {
    expect(read('tests/fixtures/undeclared-routes.json')).not.toMatch(/workspace\/tokens/)
  })

  it('is not called by the handover panel', () => {
    expect(read('src/components/workspace-admin/HandoverPanel.tsx')).not.toMatch(
      /workspace\/tokens/,
    )
  })
})

describe('/settings/developer without the studio', () => {
  const page = read('app/settings/developer/page.tsx')

  it('does not import or mount the removed component', () => {
    expect(page).not.toMatch(/DeveloperTokensStudio/)
  })

  it('keeps the other panels and says where keys live', () => {
    for (const name of [
      'InboundEndpointsPanel',
      'WebhookSubscriptionsPanel',
      'SyncDiagnosticsPanel',
      'LinkIndexDiagnosticsSection',
    ]) {
      expect(page).toContain(`<${name} />`)
    }
    expect(page).toContain("t('s56.dev.keys.note')")
    expect(page).toContain('href="/automations"')
  })

  it('has its replacement copy in both locales', () => {
    const lanes = '../../packages/core/src/i18n/catalogs/lanes/s56-tokens-removal'
    for (const file of [`${lanes}.ts`, `${lanes}.ar.ts`]) {
      const text = read(file)
      expect(text).toContain("'s56.dev.keys.note'")
      expect(text).toContain("'s56.dev.keys.link'")
    }
  })

  it('no longer labels its nav entry as tokens', () => {
    expect(read('src/components/nav.ts')).not.toMatch(/label: 'API tokens'/)
  })
})
