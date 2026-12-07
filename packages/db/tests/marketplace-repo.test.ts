/**
 * Marketplace repository guarantees (spec 07 MKT-300 to MKT-303):
 * the catalog is built-ins plus real published listings; install copies, never activates silently;
 * a failing design cannot be published or activated; updates keep three versions, protect local
 * edits, and roll back; a removed install can be installed again and the count keeps rising.
 */
import { mkdtempSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { beforeAll, beforeEach, describe, expect, it } from 'vitest'
import { BUILTIN_DESIGNS, duplicateDesignSystem } from '@learning-hub/core/design-systems'
import {
  MarketplaceGateError,
  MarketplaceStateError,
  designVersions,
  designs,
  designHistory,
  getActiveDesign,
  getDesign,
  getInstall,
  getListing,
  initDb,
  installListing,
  listCatalog,
  listInstalls,
  marketplaceInstalls,
  marketplaceListings,
  publishListing,
  removeInstall,
  rollbackInstall,
  updateDesign,
  updateInstall,
  withdrawListing,
  type LearningHubDB,
} from '../src/index'

let db: LearningHubDB

const mine = (id = 'dusk-theme', name = 'Dusk') =>
  duplicateDesignSystem(BUILTIN_DESIGNS[1], id, name)
const tweak = (doc: ReturnType<typeof mine>, accent: string) => ({
  ...doc,
  seeds: { ...doc.seeds, light: { ...doc.seeds.light, accent } },
})

beforeAll(async () => {
  const dir = mkdtempSync(join(tmpdir(), 'lh-market-'))
  db = await initDb({ path: join(dir, 'test.db') })
})
beforeEach(() => {
  db.delete(designVersions).run()
  db.delete(marketplaceInstalls).run()
  db.delete(marketplaceListings).run()
  db.delete(designs).run()
})

describe('catalog', () => {
  it('has the built-ins before anything is published', () => {
    const cat = listCatalog(db)
    expect(cat).toHaveLength(BUILTIN_DESIGNS.length)
    expect(cat.every((l) => l.source === 'builtin')).toBe(true)
  })
  it('publishes, bumps the version only when content changed, and withdraws', () => {
    const a = publishListing({ doc: mine() }, db)
    expect(a.created).toBe(true)
    expect(a.listing.version).toBe(1)
    expect(publishListing({ doc: mine() }, db).versionBumped).toBe(false)
    const b = publishListing({ doc: tweak(mine(), '#8a3ffc') }, db)
    expect(b.versionBumped).toBe(true)
    expect(b.listing.version).toBe(2)
    expect(listCatalog(db).some((l) => l.id === 'dusk-theme')).toBe(true)
    expect(withdrawListing('dusk-theme', { workspaceId: null, isInstallOwner: true }, db)).toBe(
      true,
    )
    expect(listCatalog(db).some((l) => l.id === 'dusk-theme')).toBe(false)
    expect(getListing('dusk-theme', db)?.withdrawn).toBe(true)
  })
  it('refuses a built-in id and a design that fails contrast', () => {
    expect(() => publishListing({ doc: BUILTIN_DESIGNS[0] }, db)).toThrow()
    const base = mine('bad-theme', 'Bad')
    const grey = { bg: '#808080', surface: '#808080', text: '#808080', accent: '#808080' }
    const worse = {
      ...base,
      seeds: { light: grey, dark: grey },
      overrides: { light: {}, dark: {} },
    }
    expect(() => publishListing({ doc: worse }, db)).toThrow(MarketplaceGateError)
  })
})

describe('install, update, rollback', () => {
  it('installs without activating, counts installs, and installs a built-in as an editable copy', () => {
    publishListing({ doc: mine() }, db)
    const r = installListing('dusk-theme', {}, db)
    expect(r.activated).toBe(false)
    expect(getActiveDesign(db)).toBeNull()
    expect(getDesign('dusk-theme', db)).not.toBeNull()
    expect(getListing('dusk-theme', db)!.listing.installCount).toBe(1)
    expect(() => installListing('dusk-theme', {}, db)).toThrow(MarketplaceStateError)
    const b = installListing(BUILTIN_DESIGNS[0].id, { activate: true }, db)
    expect(b.record.designId).toBe(`${BUILTIN_DESIGNS[0].id}-copy`)
    expect(getActiveDesign(db)?.id).toBe(b.record.designId)
    expect(listInstalls(db)).toHaveLength(2)
  })
  it('updates a clean install in place and keeps three versions', () => {
    publishListing({ doc: mine() }, db)
    installListing('dusk-theme', {}, db)
    for (const [i, c] of ['#8a3ffc', '#0f62fe', '#198038', '#a2191f'].entries()) {
      publishListing({ doc: tweak(mine(), c) }, db)
      const u = updateInstall('dusk-theme', {}, db)
      expect(u.record.version).toBe(i + 2)
    }
    expect(designHistory('dusk-theme', db).map((h) => h.version)).toEqual([5, 4, 3])
    expect(() => updateInstall('dusk-theme', {}, db)).toThrow(MarketplaceStateError)
  })
  it('protects a locally edited copy and saves the update as a new design', () => {
    publishListing({ doc: mine() }, db)
    installListing('dusk-theme', {}, db)
    updateDesign('dusk-theme', { doc: tweak(mine(), '#ff00aa') }, db)
    publishListing({ doc: tweak(mine(), '#8a3ffc') }, db)
    expect(() => updateInstall('dusk-theme', {}, db)).toThrow(/edited/)
    const u = updateInstall('dusk-theme', { saveAsNew: true }, db)
    expect(u.savedAsNew).toBe(true)
    expect(u.design.id).toBe('dusk-theme-copy')
    expect(getDesign('dusk-theme', db)!.seeds.light.accent).toBe('#ff00aa')
  })
  it('rolls back to a kept version', () => {
    publishListing({ doc: mine() }, db)
    installListing('dusk-theme', {}, db)
    const v1 = getDesign('dusk-theme', db)!.seeds.light.accent
    publishListing({ doc: tweak(mine(), '#8a3ffc') }, db)
    updateInstall('dusk-theme', {}, db)
    const back = rollbackInstall('dusk-theme', 1, db)
    expect(back.design.seeds.light.accent).toBe(v1)
    expect(back.record.version).toBe(1)
    expect(() => rollbackInstall('dusk-theme', 9, db)).toThrow(MarketplaceStateError)
  })
  it('removes an install and allows installing again', () => {
    publishListing({ doc: mine() }, db)
    installListing('dusk-theme', {}, db)
    expect(removeInstall('dusk-theme', db)).toBe(true)
    expect(getInstall('dusk-theme', db)).toBeNull()
    installListing('dusk-theme', {}, db)
    expect(getListing('dusk-theme', db)!.listing.installCount).toBe(2)
  })
  it('refuses to install a withdrawn listing', () => {
    publishListing({ doc: mine() }, db)
    withdrawListing('dusk-theme', { workspaceId: null, isInstallOwner: true }, db)
    expect(() => installListing('dusk-theme', {}, db)).toThrow(/no longer available/)
  })
})
