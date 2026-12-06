'use client'

/**
 * How the page looks: theme, e-ink mode and the display options (spec 18/07 RAX-006, RAX-008; 18/24 CIT-006).
 *
 * Five themes with their contrast measured here rather than in the eye of whoever changed a hex — body
 * text AAA, muted text and links AA, and the ink colour above the UI floor on every page. E-ink mode
 * is switched on by hand and never guessed from the user agent, because the same device is often
 * both; in it nothing animates, colour becomes a pattern with a word beside it, and images go grey.
 * The display options apply to reflowable text only, so a fixed-layout page says so instead of
 * offering controls that quietly do nothing, and an Arabic page never gets a Latin-only face.
 */
import React, { useEffect, useState } from 'react'
import { formatAppNumber } from '@/lib/format'
import { Panel, SelectField, Slider, Toggle } from '@/ui'
import { readDeviceStorage, writeDeviceStorage } from '@/lib/device-storage'
import {
  COLUMN_MAX,
  COLUMN_MIN,
  DEFAULT_DISPLAY,
  FONTS,
  LETTER_SPACING_MAX,
  LINE_SPACING_MAX,
  LINE_SPACING_MIN,
  clampPrefs,
  displayFor,
  preview,
  type DisplayPrefs,
  type LayoutKind,
} from '@learning-hub/core/reading/display'
import {
  EINK_DITHER_KEY,
  EINK_MODE_KEY,
  HIGHLIGHT_KIND_KEYS,
  einkMode,
  highlightPattern,
  readerSurfaceStyle,
  type HighlightKind,
} from '@learning-hub/core/reading/eink'
import {
  readingTheme,
  readingThemeList,
  themeContrast,
  type ReadingThemeId,
} from '@learning-hub/core/reading/themes'
import { useReadingTranslator } from '@/components/reading/reading-locale'
import '../reading-lane-catalogs'

const THEME_KEY = 'reading.studio.theme'
const DISPLAY_KEY = 'reading.studio.display'

const KINDS: readonly HighlightKind[] = ['highlight', 'note', 'bookmark', 'flag']

function readPrefs(): DisplayPrefs {
  const raw = readDeviceStorage(DISPLAY_KEY)
  if (raw === null) return DEFAULT_DISPLAY
  try {
    const parsed = JSON.parse(raw) as Partial<DisplayPrefs>
    return clampPrefs({ ...DEFAULT_DISPLAY, ...parsed })
  } catch {
    return DEFAULT_DISPLAY
  }
}

export function ReaderDisplayPanel({
  language,
  className,
}: {
  /** The document's language, which decides the script the font has to cover. */
  language: string | null
  className?: string
}) {
  const { t } = useReadingTranslator()
  const [themeId, setThemeId] = useState<ReadingThemeId>('light')
  const [eink, setEink] = useState(false)
  const [dither, setDither] = useState(false)
  const [prefs, setPrefs] = useState<DisplayPrefs>(DEFAULT_DISPLAY)
  const [layout, setLayout] = useState<LayoutKind>('reflowable')

  useEffect(() => {
    const storedTheme = readDeviceStorage(THEME_KEY)
    if (storedTheme !== null && readingThemeList().some((theme) => theme.id === storedTheme)) {
      setThemeId(storedTheme as ReadingThemeId)
    }
    setEink(einkMode(readDeviceStorage(EINK_MODE_KEY)))
    setDither(einkMode(readDeviceStorage(EINK_DITHER_KEY)))
    setPrefs(readPrefs())
  }, [])

  const theme = readingTheme(themeId)
  const contrast = themeContrast(theme)
  const script: 'latin' | 'arabic' = (language ?? '').toLowerCase().startsWith('ar')
    ? 'arabic'
    : 'latin'
  const display = preview(prefs, script)
  const fixed = displayFor(prefs, 'fixed', script)
  const surface = readerSurfaceStyle({ theme, eink, dither })

  const chooseTheme = (id: ReadingThemeId) => {
    setThemeId(id)
    writeDeviceStorage(THEME_KEY, id)
  }
  const savePrefs = (next: DisplayPrefs) => {
    const clamped = clampPrefs(next)
    setPrefs(clamped)
    writeDeviceStorage(DISPLAY_KEY, JSON.stringify(clamped))
  }

  return (
    <Panel className={className} title={t('l6d.display.options')} data-testid="display-panel">
      <section aria-label={t('l6d.display.themes')} className="space-y-2">
        <h3 className="text-sm font-medium">{t('l6d.display.themes')}</h3>
        <div className="flex flex-wrap gap-2" role="group" aria-label={t('l6d.display.themes')}>
          {readingThemeList().map((entry) => (
            <button
              key={entry.id}
              type="button"
              aria-pressed={entry.id === themeId}
              onClick={() => chooseTheme(entry.id)}
              className={`min-h-11 rounded-lg border px-3 py-1 text-xs ${
                entry.id === themeId
                  ? 'border-(--hub-accent) font-medium'
                  : 'border-neutral-200 dark:border-(--hub-border)'
              }`}
              style={{ background: entry.background, color: entry.text }}
            >
              {t(entry.nameKey)}
            </button>
          ))}
        </div>
        <p className="text-xs text-tertiary">
          {t('l6d.display.contrast', {
            // A ratio is a number a reader reads, so it takes the interface's digits: `toFixed` alone
            // printed 18.88 in Latin on the Arabic surface (#2326).
            text: formatAppNumber(contrast.text, { minimumFractionDigits: 2, maximumFractionDigits: 2 }),
            muted: formatAppNumber(contrast.muted, { minimumFractionDigits: 2, maximumFractionDigits: 2 }),
            link: formatAppNumber(contrast.link, { minimumFractionDigits: 2, maximumFractionDigits: 2 }),
            ink: formatAppNumber(contrast.ink, { minimumFractionDigits: 2, maximumFractionDigits: 2 }),
          })}
        </p>
        <p className="text-xs text-tertiary">
          {contrast.ok ? t('l6d.display.contrastOk') : t('l6d.display.contrastFail')}
        </p>
      </section>

      <section
        aria-label={t('l6d.display.preview')}
        className="space-y-1 rounded-lg border border-neutral-200 p-3 dark:border-(--hub-border)"
        style={{
          background: theme.background,
          color: theme.text,
          transition: surface.transition,
          fontFamily: display.vars['--reading-font'],
          lineHeight: display.vars['--reading-line-height'],
          letterSpacing: display.vars['--reading-letter-spacing'],
          maxWidth: display.vars['--reading-measure'],
          filter: surface.images === 'greyscale' ? 'grayscale(1)' : undefined,
        }}
        data-testid="display-preview"
      >
        <p style={{ color: theme.muted }} className="text-xs">
          {t('l6d.display.previewLabel')}
        </p>
        <p className="text-sm">{t('l6d.display.sample')}</p>
        <p className="text-sm" style={{ color: theme.link }}>
          {t('l6d.display.sampleLink')}
        </p>
        <p className="text-sm" style={{ background: theme.highlight }}>
          {t('l6d.display.sampleHighlight')}
        </p>
        {surface.highlight === 'pattern' ? (
          <ul className="mt-1 space-y-1 text-xs" data-testid="eink-legend">
            {KINDS.map((kind) => (
              <li key={kind}>
                {t(HIGHLIGHT_KIND_KEYS[kind])}: {highlightPattern(kind)}
              </li>
            ))}
          </ul>
        ) : null}
      </section>

      <Toggle
        label={t('l6.reader.eink.switch')}
        description={t('l6.reader.eink.switchHint')}
        checked={eink}
        onChange={(next) => {
          setEink(next)
          writeDeviceStorage(EINK_MODE_KEY, String(next))
        }}
      />
      {eink ? (
        <Toggle
          label={t('l6.reader.eink.dither')}
          checked={dither}
          onChange={(next) => {
            setDither(next)
            writeDeviceStorage(EINK_DITHER_KEY, String(next))
          }}
        />
      ) : null}
      {surface.still ? <p className="text-xs text-tertiary">{t('l6d.display.still')}</p> : null}

      <section aria-label={t('l6d.display.options')} className="space-y-2">
        <h3 className="text-sm font-medium">{t('l6d.display.textSection')}</h3>
        <SelectField
          label={t('l6d.display.layoutKind')}
          value={layout}
          onChange={(event) => setLayout(event.target.value as LayoutKind)}
          className="w-48"
        >
          <option value="reflowable">{t('l6d.display.reflowable')}</option>
          <option value="fixed">{t('l6.reader.layout.fixed')}</option>
        </SelectField>
        {displayFor(prefs, layout, script).editable ? (
          <>
            <SelectField
              label={t('l6d.display.font')}
              value={prefs.fontId}
              onChange={(event) => savePrefs({ ...prefs, fontId: event.target.value })}
              className="w-48"
            >
              {FONTS.filter((font) => font.script === script).map((font) => (
                <option key={font.id} value={font.id}>
                  {t(`l6x.font.${font.id}`)}
                </option>
              ))}
            </SelectField>
            <Slider
              label={t('l6d.display.lineSpacing')}
              value={prefs.lineSpacing}
              min={LINE_SPACING_MIN}
              max={LINE_SPACING_MAX}
              step={0.1}
              onChange={(next) => savePrefs({ ...prefs, lineSpacing: next })}
              format={(value) =>
                formatAppNumber(value, { minimumFractionDigits: 1, maximumFractionDigits: 1 })
              }
            />
            <Slider
              label={t('l6d.display.letterSpacing')}
              value={prefs.letterSpacing}
              min={0}
              max={LETTER_SPACING_MAX}
              step={0.01}
              onChange={(next) => savePrefs({ ...prefs, letterSpacing: next })}
              format={(value) =>
                `${formatAppNumber(value, { minimumFractionDigits: 2, maximumFractionDigits: 2 })}em`
              }
            />
            <Slider
              label={t('l6d.display.columnWidth')}
              value={prefs.columnWidth}
              min={COLUMN_MIN}
              max={COLUMN_MAX}
              step={1}
              onChange={(next) => savePrefs({ ...prefs, columnWidth: next })}
              format={(value) => `${formatAppNumber(value)}ch`}
            />
            <Toggle
              label={t('l6d.display.warm')}
              checked={prefs.warmBackground}
              onChange={(next) => savePrefs({ ...prefs, warmBackground: next })}
            />
            <Toggle
              label={t('l6d.display.sync')}
              description={t('l6d.display.syncNote')}
              checked={prefs.syncAcrossDevices}
              onChange={(next) => savePrefs({ ...prefs, syncAcrossDevices: next })}
            />
          </>
        ) : (
          <p className="text-xs text-tertiary">{t(fixed.note ?? 'l6d.display.fixedNote')}</p>
        )}
      </section>
    </Panel>
  )
}
