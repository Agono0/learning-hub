'use client'

/**
 * The page's own width and font (spec 02.05 BLK-110: width and font are per page). "My default"
 * clears the page value, so the page follows the value set in Settings > Editor again.
 */
import { SelectField } from '@/ui'
import { BLOCK_WIDTHS, FONTS } from '@learning-hub/core/blocks/editor-prefs'
import { useAppTranslator } from '@/lib/use-app-translator'
import { useEditorPrefs, writePageEditorPref } from '@/lib/editor-prefs-store'

export function PageLayoutControls({ pageId, locale }: { pageId: string; locale: string }) {
  const { t } = useAppTranslator(locale)
  const { page } = useEditorPrefs(pageId)
  return (
    <div
      role="group"
      aria-label={t('editor.layout.label')}
      className="flex flex-wrap justify-end gap-2"
    >
      <SelectField
        label={t('editor.prefs.width')}
        value={page.width ?? ''}
        onChange={(event) =>
          writePageEditorPref(pageId, 'width', (event.target.value || undefined) as never)
        }
      >
        <option value="">{t('editor.layout.default')}</option>
        {BLOCK_WIDTHS.map((width) => (
          <option key={width} value={width}>
            {t(`editor.prefs.width.${width}`)}
          </option>
        ))}
      </SelectField>
      <SelectField
        label={t('editor.prefs.font')}
        value={page.font ?? ''}
        onChange={(event) =>
          writePageEditorPref(pageId, 'font', (event.target.value || undefined) as never)
        }
      >
        <option value="">{t('editor.layout.default')}</option>
        {FONTS.map((font) => (
          <option key={font} value={font}>
            {t(`editor.prefs.font.${font}`)}
          </option>
        ))}
      </SelectField>
    </div>
  )
}
