import { describe, expect, it } from 'vitest'
import {
  DB_RECIPE_STEPS,
  disposeEvent,
  initDbForwardsVfs,
  POOL_VFS_NAME,
  registersAsDefaultVfs,
  requestUrl,
  requiresExplicitDisposeForDurability,
  workerSpawnSites,
} from '../src/platform-hub-db-recipe'

describe('PLAT-1000 hub worker DB recipe', () => {
  it('rule 1/2: the recipe order is the worker wiring', () => {
    expect(DB_RECIPE_STEPS).toEqual([
      'init-sqlite-wasm',
      'install-opfs-sahpool',
      'register-default-vfs',
      'init-db',
    ])
  })

  it('rule 1: initDb cannot forward a VFS, which is why the recipe is manual', () => {
    expect(initDbForwardsVfs()).toBe(false)
    expect(POOL_VFS_NAME).toBe('opfs-sahpool')
  })

  it('rule 2: the pool is registered as the DEFAULT VFS', () => {
    expect(registersAsDefaultVfs()).toBe(true)
  })

  it('rule 3: dispose rides pagehide and durability does not depend on it', () => {
    expect(disposeEvent()).toBe('pagehide')
    expect(requiresExplicitDisposeForDurability()).toBe(false)
  })

  it('rule 4: the pipeline builds a synthetic request URL', () => {
    expect(requestUrl('/api/tasks')).toBe('http://hub.local/api/tasks')
    expect(requestUrl('/api/tasks', 'day=2026-12-02')).toBe(
      'http://hub.local/api/tasks?day=2026-12-02',
    )
  })

  it('rule 5: exactly one spawn site', () => {
    expect(workerSpawnSites()).toBe(1)
  })
})
