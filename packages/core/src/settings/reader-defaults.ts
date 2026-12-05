/**
 * The epub reader's typography (spec 18/04 RDG-003): four settings the reader reads and writes by id.
 * They were never declared, and the settings store throws on an unknown id, so the reader crashed on
 * load. Limits and defaults come from `epub/reader`, so the two cannot drift.
 */
import { DEFAULT_TYPOGRAPHY, TYPOGRAPHY_LIMITS } from '../epub/reader'
import type { SettingDef } from './registry'

export const READER_TYPOGRAPHY_DEFS: readonly SettingDef[] = [
  {
    id: 'reader.fontScale',
    section: 'appearance',
    labelKey: 'settings.reader.fontScale.label',
    descriptionKey: 'settings.reader.fontScale.description',
    type: 'number',
    default: DEFAULT_TYPOGRAPHY.fontScale,
    min: TYPOGRAPHY_LIMITS.fontScale.min,
    max: TYPOGRAPHY_LIMITS.fontScale.max,
    scope: 'device',
    apply: 'live',
    keywords: { en: ['book', 'epub', 'text size'], ar: ['كتاب', 'حجم النص'] },
  },
  {
    id: 'reader.lineHeight',
    section: 'appearance',
    labelKey: 'settings.reader.lineHeight.label',
    descriptionKey: 'settings.reader.lineHeight.description',
    type: 'number',
    default: DEFAULT_TYPOGRAPHY.lineHeight,
    min: TYPOGRAPHY_LIMITS.lineHeight.min,
    max: TYPOGRAPHY_LIMITS.lineHeight.max,
    scope: 'device',
    apply: 'live',
    keywords: { en: ['book', 'epub', 'line spacing'], ar: ['كتاب', 'تباعد الأسطر'] },
  },
  {
    id: 'reader.measure',
    section: 'appearance',
    labelKey: 'settings.reader.measure.label',
    descriptionKey: 'settings.reader.measure.description',
    type: 'number',
    default: DEFAULT_TYPOGRAPHY.measure,
    min: TYPOGRAPHY_LIMITS.measure.min,
    max: TYPOGRAPHY_LIMITS.measure.max,
    scope: 'device',
    apply: 'live',
    keywords: { en: ['book', 'epub', 'line length'], ar: ['كتاب', 'طول السطر'] },
  },
  {
    id: 'reader.theme',
    section: 'appearance',
    labelKey: 'settings.reader.theme.label',
    descriptionKey: 'settings.reader.theme.description',
    type: 'enum',
    options: ['paper', 'sepia', 'night'],
    default: DEFAULT_TYPOGRAPHY.theme,
    scope: 'device',
    apply: 'live',
    keywords: { en: ['book', 'epub', 'sepia', 'night'], ar: ['كتاب', 'داكن'] },
  },
]
