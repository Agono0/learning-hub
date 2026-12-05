import { describe, expect, it } from 'vitest'
import { createTranslator } from '@learning-hub/core/i18n/index'

describe('connection announcements (16.52 LNS-002)', () => {
  it('have English and Arabic text', () => {
    for (const locale of ['en', 'ar']) {
      const t = createTranslator(locale).t
      expect(t('announce.offline')).not.toBe('announce.offline')
      expect(t('announce.online')).not.toBe('announce.online')
    }
  })
})
