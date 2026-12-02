/**
 * The reader's own settings (spec 18/30 RDM-005).
 *
 * Font, size, line height and direction are the reader's, not the book's, with one exception: direction starts as
 * `auto` per book, because an Arabic book should open right to left before anyone visits a settings panel. Everything
 * here is tolerant on read: a stored row written by an older build, a hand-edited value or a font that no longer
 * exists falls back per field instead of resetting the whole panel, because losing someone's font because one number
 * was out of range is the kind of bug they never report and always notice.
 */

import { DEFAULT_SIZE_LEVEL, LINE_HEIGHT_DEFAULT, findFont } from './arabic-fonts'
import { isDirectionPreference, type DirectionPreference } from './reader-direction'

export interface ReaderSettings {
  fontId: string
  /** Index into the script's own size scale, not a pixel value, so Arabic and Latin keep their own scales. */
  sizeLevel: number
  lineHeight: number
  direction: DirectionPreference
}

export const SIZE_LEVEL_MIN = 0
export const SIZE_LEVEL_MAX = 5

export const DEFAULT_READER_SETTINGS: ReaderSettings = {
  fontId: 'noto-naskh-arabic',
  sizeLevel: DEFAULT_SIZE_LEVEL,
  lineHeight: LINE_HEIGHT_DEFAULT,
  direction: 'auto',
}

function clampSizeLevel(value: unknown): number {
  const n = typeof value === 'number' ? value : Number(value)
  if (!Number.isFinite(n)) return DEFAULT_READER_SETTINGS.sizeLevel
  return Math.max(SIZE_LEVEL_MIN, Math.min(SIZE_LEVEL_MAX, Math.round(n)))
}

function fontIdOr(value: unknown, fallback: string): string {
  return typeof value === 'string' && findFont(value) ? value : fallback
}

function lineHeightOr(value: unknown): number {
  const n = typeof value === 'number' ? value : Number(value)
  if (!Number.isFinite(n)) return DEFAULT_READER_SETTINGS.lineHeight
  // Clamping is the typography module's job; a value outside the range is pulled back, never stored as-is.
  return Math.max(1.4, Math.min(2.2, n))
}

/** A settings object from anything that claims to be one. Never throws, never returns a half-filled object. */
export function parseReaderSettings(raw: unknown): ReaderSettings {
  let value: unknown = raw
  if (typeof raw === 'string') {
    try {
      value = JSON.parse(raw)
    } catch {
      return { ...DEFAULT_READER_SETTINGS }
    }
  }
  if (!value || typeof value !== 'object') return { ...DEFAULT_READER_SETTINGS }
  const record = value as Record<string, unknown>
  return {
    fontId: fontIdOr(record.fontId, DEFAULT_READER_SETTINGS.fontId),
    sizeLevel: clampSizeLevel(record.sizeLevel),
    lineHeight: lineHeightOr(record.lineHeight),
    direction: isDirectionPreference(record.direction) ? record.direction : 'auto',
  }
}

/** The stored form: JSON, so the row is one column and an older reader can ignore fields it does not know. */
export function serializeReaderSettings(settings: ReaderSettings): string {
  return JSON.stringify(parseReaderSettings(settings))
}

/** A change from the settings panel: only the fields the reader touched, applied over the current settings. */
export function withSetting(
  settings: ReaderSettings,
  change: Partial<Record<keyof ReaderSettings, unknown>>,
): ReaderSettings {
  return parseReaderSettings({ ...settings, ...change })
}

export function isDefaultSettings(settings: ReaderSettings): boolean {
  const d = DEFAULT_READER_SETTINGS
  return (
    settings.fontId === d.fontId &&
    settings.sizeLevel === d.sizeLevel &&
    settings.lineHeight === d.lineHeight &&
    settings.direction === d.direction
  )
}
