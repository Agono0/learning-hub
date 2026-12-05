/**
 * The rows of the editor preferences section (spec 02.05 BLK-110): one list, so the settings screen
 * draws exactly the preferences `editor-prefs.ts` stores, and the settings search can index the
 * same ids and labels without a second copy. Each row names its i18n keys (English source and
 * Arabic translation live in `editor-prefs-S6-C.*`), its current value reader and its writer, both
 * pure over `EditorPrefs`.
 *
 * Vim mode has its row since the key layer reads it (`keyfirst/vim.ts` through the app's Vim key
 * hook): off by default, and never active while a text field has focus.
 */
import { DEFAULT_PREFS, FAMILIES, type Family } from './autoformat/index'
import {
  BLOCK_WIDTHS,
  DIGIT_DISPLAYS,
  FONTS,
  LINE_SPACINGS,
  TEXT_SIZES,
  setAutoformat,
  setPref,
  type EditorPrefs,
} from './editor-prefs'

export type EditorPrefRow =
  | {
      kind: 'choice'
      id: string
      labelKey: string
      hintKey: string
      /** True for a value that is set per page (width, font): the row sets the default for new pages. */
      perPage: boolean
      options: readonly string[]
      optionKey: (option: string) => string
      read: (prefs: EditorPrefs) => string
      write: (prefs: EditorPrefs, option: string) => EditorPrefs
    }
  | {
      kind: 'switch'
      id: string
      labelKey: string
      hintKey: string
      perPage: false
      read: (prefs: EditorPrefs) => boolean
      write: (prefs: EditorPrefs, on: boolean) => EditorPrefs
    }

function choice<K extends 'width' | 'textSize' | 'font' | 'lineSpacing' | 'digits'>(
  key: K,
  options: readonly EditorPrefs[K][],
  perPage: boolean,
): EditorPrefRow {
  return {
    kind: 'choice',
    id: `editor.${key}`,
    labelKey: `editor.prefs.${key}`,
    hintKey: `editor.prefs.${key}.hint`,
    perPage,
    options,
    optionKey: (option) => `editor.prefs.${key}.${option}`,
    read: (prefs) => prefs[key],
    write: (prefs, option) =>
      (options as readonly string[]).includes(option)
        ? setPref(prefs, key, option as EditorPrefs[K])
        : prefs,
  }
}

const familyRow = (family: Family): EditorPrefRow => ({
  kind: 'switch',
  id: `editor.autoformat.${family}`,
  labelKey: `editor.prefs.autoformat.${family}`,
  hintKey: `editor.prefs.autoformat.${family}.hint`,
  perPage: false,
  read: (prefs) => prefs.autoformat[family] ?? DEFAULT_PREFS[family],
  write: (prefs, on) => setAutoformat(prefs, family, on),
})

export const EDITOR_PREF_ROWS: readonly EditorPrefRow[] = [
  choice('width', BLOCK_WIDTHS, true),
  choice('textSize', TEXT_SIZES, false),
  choice('font', FONTS, true),
  choice('lineSpacing', LINE_SPACINGS, false),
  choice('digits', DIGIT_DISPLAYS, false),
  {
    kind: 'switch',
    id: 'editor.spellcheck',
    labelKey: 'editor.prefs.spellcheck',
    hintKey: 'editor.prefs.spellcheck.hint',
    perPage: false,
    read: (prefs) => prefs.spellcheck,
    write: (prefs, on) => setPref(prefs, 'spellcheck', on),
  },
  {
    kind: 'switch',
    id: 'editor.vimMode',
    labelKey: 's6am.vim.label',
    hintKey: 's6am.vim.hint',
    perPage: false,
    read: (prefs) => prefs.vimMode,
    write: (prefs, on) => setPref(prefs, 'vimMode', on),
  },
  ...FAMILIES.map(familyRow),
]
