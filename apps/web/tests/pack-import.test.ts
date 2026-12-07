/**
 * Unit tests for the web pack import orchestration (AMB-1904): the
 * decode-all-or-refuse gate (rule 6), local persistence and version
 * replacement. Adapters are fakes; no jsdom needed (same pattern as the
 * audio-session tests).
 */

import { describe, expect, it } from 'vitest'
import { importPackUnpacked, type PackImportAdapters } from '../src/lib/pack-import'
import { type InstalledPackRecord } from '@learning-hub/core/audio/packs'

const AUDIO = new Uint8Array([1, 2, 3, 4])

async function manifest() {
  const digest = await crypto.subtle.digest('SHA-256', AUDIO.slice().buffer as ArrayBuffer)
  const sha256 = [...new Uint8Array(digest)].map((b) => b.toString(16).padStart(2, '0')).join('')
  return {
    id: 'rain-pack',
    version: 1,
    name: 'Rain Pack',
    author: 'Field Recordings Co',
    files: [{ path: 'rain/loop.ogg', bytes: AUDIO.length, sha256, license: 'CC0' }],
  }
}

function fakeAdapters(overrides: Partial<PackImportAdapters> = {}) {
  const saved: [string, string][] = []
  const deleted: string[] = []
  const emitted: [string, string][] = []
  let installed: InstalledPackRecord[] = []
  const adapters: PackImportAdapters = {
    decodeAudio: async () => {},
    saveFile: async (packId, path) => {
      saved.push([packId, path])
    },
    deleteFiles: async (packId) => {
      deleted.push(packId)
    },
    readInstalled: () => installed,
    writeInstalled: (records) => {
      installed = records
    },
    now: () => '2026-11-29T06:00:00.000Z',
    emit: (event, packId) => {
      emitted.push([event, packId])
    },
    ...overrides,
  }
  return { adapters, saved, deleted, emitted, getInstalled: () => installed }
}

const FILES = new Map([['rain/loop.ogg', AUDIO]])

describe('pack import orchestration (web)', () => {
  it('decodes, stores and records a valid pack, then emits soundpack.imported', async () => {
    const { adapters, saved, emitted, getInstalled } = fakeAdapters()
    const report = await importPackUnpacked(await manifest(), FILES, adapters)
    expect(report.ok).toBe(true)
    expect(saved).toEqual([['rain-pack', 'rain/loop.ogg']])
    expect(getInstalled()).toHaveLength(1)
    expect(getInstalled()[0].imported).toBe(true)
    expect(getInstalled()[0].author).toBe('Field Recordings Co')
    expect(emitted).toEqual([['soundpack.imported', 'rain-pack']])
  })

  it('refuses the whole pack when one layer fails to decode (rule 6)', async () => {
    const { adapters, saved, getInstalled } = fakeAdapters({
      decodeAudio: async () => {
        throw new Error('not audio')
      },
    })
    const report = await importPackUnpacked(await manifest(), FILES, adapters)
    expect(report.ok).toBe(false)
    if (!report.ok) expect(report.errors[0]).toContain('refused')
    expect(saved).toEqual([])
    expect(getInstalled()).toEqual([])
  })

  it('replaces an older version: old files dropped, record swapped', async () => {
    const existing: InstalledPackRecord = {
      id: 'rain-pack',
      version: 1,
      bytes: 1,
      licenses: ['CC0'],
      installedAt: '2026-11-01T00:00:00.000Z',
      imported: true,
    }
    const { adapters, deleted, getInstalled } = fakeAdapters({
      readInstalled: () => [existing],
    })
    const upgraded = { ...(await manifest()), version: 2 }
    const report = await importPackUnpacked(upgraded, FILES, adapters)
    expect(report.ok).toBe(true)
    if (report.ok) expect(report.replacedVersion).toBe(1)
    expect(deleted).toEqual(['rain-pack'])
    expect(getInstalled()).toHaveLength(1)
    expect(getInstalled()[0].version).toBe(2)
  })

  it('does not touch storage when core validation refuses the pack', async () => {
    const { adapters, saved, emitted } = fakeAdapters()
    const bad = { id: 'x', version: 1, name: 'X', files: [] }
    const report = await importPackUnpacked(bad, FILES, adapters)
    expect(report.ok).toBe(false)
    expect(saved).toEqual([])
    expect(emitted).toEqual([])
  })
})
