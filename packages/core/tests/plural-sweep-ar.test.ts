import { describe, expect, it } from 'vitest'
import { LANE_FILES } from '../src/i18n/catalogs/lanes/files'
import { formatMessage, hasPlural, validateMessage } from '../src/i18n/plural'

/**
 * Arabic count messages that were frozen in one grammatical form and now select on the count
 * (plural sweep, batch 1: the capture lanes). Each batch adds its keys here.
 */
const SWEPT = [
  'capdg.matches',
  'capdg.total',
  'caporg.ageDays',
  'caporg.archiveDone',
  'caporg.bulkDone',
  'caporg.folderDone',
  'caporg.linksAdd',
  'caporg.linksAdded',
  'caporg.linksSkipped',
  'caporg.mergeCount',
  'caporg.mergeDaysLeft',
  'caporg.mergeDone',
  'caporg.restored',
  'caporg.selected',
  'caporg.splitDone',
  'caporg.tagCount',
  'caporg.tagDone',
  'capsrc.captureCount',
  'capsrc.dupes',
  'capture.a11y.sheet.shareTarget',
  'capture.audio.retentionSummary',
  'capture.digest.sentence',
  'capture.drop.queued',
  'capture.files.done',
  'capture.files.preview',
  'capture.files.skipped',
  'capture.mail.held',
  'capture.share.handoff.dropped',
  'capture.share.waiting',
  'capture.template.previewCut',
]

const arabic = (key: string): string => {
  for (const lane of Object.values(LANE_FILES))
    if (lane.ar[key] !== undefined) return lane.ar[key] as string
  throw new Error(`no Arabic for ${key}`)
}
const say = (key: string, n: number, extra: Record<string, string | number> = {}) =>
  formatMessage(arabic(key), { n, count: n, total: n, ...extra }, 'ar').replace(
    /[\u2066-\u2069]/g,
    '',
  )

describe('swept Arabic count messages', () => {
  it.each(SWEPT)('%s selects on its count and renders cleanly at every category', (key) => {
    const template = arabic(key)
    expect(hasPlural(template)).toBe(true)
    expect(validateMessage('ar', template)).toEqual([])
    for (const n of [0, 1, 2, 3, 10, 11, 100]) {
      const out = say(key, n, { name: 'x', size: '1MB', oldestDays: 5 })
      expect(out, `${key} at ${n}`).not.toMatch(/[{}#]/)
      expect(out.trim(), `${key} at ${n}`).not.toBe('')
    }
  })

  it('agrees the noun with the number at the edges a reader notices', () => {
    expect(say('capdg.total', 1)).toBe('لقطة واحدة')
    expect(say('capdg.total', 2)).toBe('لقطتان')
    expect(say('capdg.total', 3)).toBe('3 لقطات')
    expect(say('capdg.total', 10)).toBe('10 لقطات')
    expect(say('capdg.total', 11)).toBe('11 لقطة')
    expect(say('caporg.archiveDone', 2)).toBe('تمت أرشفة لقطتين. لم يُحذف شيء.')
    expect(say('capture.mail.held', 2)).toBe('رسالتان محتجزتان.')
    expect(say('capture.files.skipped', 11)).toBe('تم تخطي 11 ملفًا.')
  })
})
