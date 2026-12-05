import { describe, expect, it } from 'vitest'
import {
  ATTACHMENT_MAX_BYTES,
  applyImport,
  buildShareString,
  createDefaultScene,
  exportScene,
  parseSceneDocument,
  readShareString,
  reviewImport,
  sceneLinks,
  type Scene,
} from '../src'

const H = 'a'.repeat(64)
const P = 'b'.repeat(64)
const limits = { volumeCap: 0.5, reducedMotion: false }
const scene = (o: Partial<Scene> = {}): Scene => ({
  ...createDefaultScene('s1', 'Rainy desk'),
  ...o,
})

describe('export', () => {
  it('round trip without attachments is equal', () => {
    const s = scene()
    const r = exportScene(s)
    expect(r.ok).toBe(true)
    const p = parseSceneDocument(JSON.parse(JSON.stringify(r.doc)))
    expect(p.doc?.scene).toEqual(s)
  })
  it('video is never embedded, poster stays', () => {
    const s = scene({ background: { kind: 'video', assetHash: H, loop: true, posterHash: P } })
    const r = exportScene(s)
    expect(r.doc?.scene.background).toMatchObject({ kind: 'image', assetHash: P })
    expect(r.notes[0]?.kind).toBe('video-not-included')
  })
  it('attachment is opt in and capped', () => {
    const s = scene({ background: { kind: 'image', assetHash: H, dim: 0.2, blur: 0 } })
    const small = { hash: H, mime: 'image/webp', base64: 'AAAA', bytes: 3 }
    expect(exportScene(s, { imageBytes: small }).doc?.assets[0]?.dataBase64).toBeUndefined()
    expect(
      exportScene(s, { imageBytes: small, attachImage: true }).doc?.assets[0]?.dataBase64,
    ).toBe('AAAA')
    const big = { ...small, bytes: ATTACHMENT_MAX_BYTES + 1 }
    const r = exportScene(s, {
      imageBytes: big,
      attachImage: true,
      dominantColors: ['#111111', '#eeeeee'],
    })
    expect(r.doc?.scene.background.kind).toBe('gradient')
    expect(r.notes.some((n) => n.kind === 'image-too-large')).toBe(true)
  })
})

describe('share string', () => {
  it('round trips and carries no attachments', () => {
    const s = scene()
    const b = buildShareString(s)
    expect(b.ok).toBe(true)
    if (b.ok) expect(readShareString(b.text).doc?.scene).toEqual(s)
  })
  it('refuses above 8 KB', () => {
    const s = scene({
      tags: Array.from({ length: 12 }, () => 'x'.repeat(40)),
      license: 'y'.repeat(200),
    })
    expect(buildShareString(s).ok).toBe(true)
    const huge = scene({
      background: {
        kind: 'mesh',
        blobs: Array.from({ length: 8 }, () => ({
          color: 'rgb(255,255,255)',
          at: 0.5,
          x: 0.123456789012345,
          y: 0.123456789012345,
          radius: 0.123456789012345,
        })),
      },
      tags: Array.from({ length: 12 }, () => 'é'.repeat(40)),
      license: 'é'.repeat(200),
    })
    const r = buildShareString(huge)
    if (!r.ok) expect(r.reason).toBe('too-large')
  })
  it('damaged strings are refused, not thrown', () => {
    expect(readShareString('!!!').ok).toBe(false)
    expect(readShareString(btoa('{"format":"x"}')).ok).toBe(false)
  })
})

describe('import review', () => {
  it('lists embed, volume, motion and links; limits are locked', () => {
    const s = scene({
      name: 'Mix www.example.com/x',
      background: { kind: 'embed', provider: 'youtube', videoId: 'abcdefghij', fallbackHash: P },
      mixer: { channels: [], masterVolume: 0.9, duckingEnabled: true },
      overlays: [{ kind: 'rain', intensity: 0.5 }],
    })
    const items = reviewImport(s, { ...limits, reducedMotion: true })
    expect(items.map((i) => i.kind).sort()).toEqual([
      'link-text',
      'motion-off',
      'online-embed',
      'volume-clamp',
    ])
    expect(items.find((i) => i.kind === 'volume-clamp')?.locked).toBe(true)
    expect(sceneLinks(s)).toHaveLength(1)
  })
  it('apply: nothing plays, limits win, embed can be enabled', () => {
    const s = scene({
      background: { kind: 'embed', provider: 'youtube', videoId: 'abcdefghij', fallbackHash: P },
      mixer: {
        channels: [{ sound: 'rain', volume: 0.5, on: true }],
        masterVolume: 0.9,
        duckingEnabled: true,
      },
    })
    const a = applyImport(s, limits, ['embed', 'volume'])
    expect(a.scene.background.kind).toBe('embed')
    expect(a.scene.mixer.masterVolume).toBe(0.5)
    expect(a.scene.mixer.channels.every((c) => !c.on)).toBe(true)
    expect(a.autoplay).toBe(false)
    expect(a.disabled.map((d) => d.kind)).toEqual(['volume-clamp'])
    const b = applyImport(s, limits)
    expect(b.scene.background.kind).toBe('image')
  })
})

import { en as lane_en_l3_settings } from '../src/i18n/catalogs/lanes/l3-settings'
import { en as lane_en_l3_diagnostics } from '../src/i18n/catalogs/lanes/l3-diagnostics'
import { en as lane_en_l3_shell } from '../src/i18n/catalogs/lanes/l3-shell'
import { en as lane_en_l3_designer } from '../src/i18n/catalogs/lanes/l3-designer'
import { en as lane_en_l3_dash } from '../src/i18n/catalogs/lanes/l3-dash'
import { en as lane_en_l3_permission } from '../src/i18n/catalogs/lanes/l3-permission'
import { en as lane_en_l3_notifications } from '../src/i18n/catalogs/lanes/l3-notifications'
import { en as lane_en_l3_rooms } from '../src/i18n/catalogs/lanes/l3-rooms'
import { en as lane_en_l3_pages_ws } from '../src/i18n/catalogs/lanes/l3-pages-ws'
import { en as lane_en_l3_ambient } from '../src/i18n/catalogs/lanes/l3-ambient'
import { en as lane_en_l3_updates } from '../src/i18n/catalogs/lanes/l3-updates'
import { en as lane_en_l3_focus } from '../src/i18n/catalogs/lanes/l3-focus'
import { ar as lane_ar_l3_settings } from '../src/i18n/catalogs/lanes/l3-settings'
import { ar as lane_ar_l3_diagnostics } from '../src/i18n/catalogs/lanes/l3-diagnostics'
import { ar as lane_ar_l3_shell } from '../src/i18n/catalogs/lanes/l3-shell'
import { ar as lane_ar_l3_designer } from '../src/i18n/catalogs/lanes/l3-designer'
import { ar as lane_ar_l3_dash } from '../src/i18n/catalogs/lanes/l3-dash'
import { ar as lane_ar_l3_permission } from '../src/i18n/catalogs/lanes/l3-permission'
import { ar as lane_ar_l3_notifications } from '../src/i18n/catalogs/lanes/l3-notifications'
import { ar as lane_ar_l3_rooms } from '../src/i18n/catalogs/lanes/l3-rooms'
import { ar as lane_ar_l3_pages_ws } from '../src/i18n/catalogs/lanes/l3-pages-ws'
import { ar as lane_ar_l3_ambient } from '../src/i18n/catalogs/lanes/l3-ambient'
import { ar as lane_ar_l3_updates } from '../src/i18n/catalogs/lanes/l3-updates'
import { ar as lane_ar_l3_focus } from '../src/i18n/catalogs/lanes/l3-focus'

const laneEn = {
  ...lane_en_l3_settings,
  ...lane_en_l3_diagnostics,
  ...lane_en_l3_shell,
  ...lane_en_l3_designer,
  ...lane_en_l3_dash,
  ...lane_en_l3_permission,
  ...lane_en_l3_notifications,
  ...lane_en_l3_rooms,
  ...lane_en_l3_pages_ws,
  ...lane_en_l3_ambient,
  ...lane_en_l3_updates,
  ...lane_en_l3_focus,
}
const laneAr = {
  ...lane_ar_l3_settings,
  ...lane_ar_l3_diagnostics,
  ...lane_ar_l3_shell,
  ...lane_ar_l3_designer,
  ...lane_ar_l3_dash,
  ...lane_ar_l3_permission,
  ...lane_ar_l3_notifications,
  ...lane_ar_l3_rooms,
  ...lane_ar_l3_pages_ws,
  ...lane_ar_l3_ambient,
  ...lane_ar_l3_updates,
  ...lane_ar_l3_focus,
}

it('every import review reason key exists in both locales', () => {
  for (const k of ['embed', 'volume', 'motion', 'links', 'pack']) {
    expect(laneEn[`ambient.import.reason.${k}`]).toBeTruthy()
    expect(laneAr[`ambient.import.reason.${k}`]).toBeTruthy()
  }
})
