/**
 * Message keys for the editor preferences section, clipboard and direction (section 6, slice C, PAGE-1). English source.
 */
export const en: Record<string, string> = {
  'editor.paste.refused':
    'This paste would add {count, plural, one {# block} other {# blocks}} and the page allows {limit}. Nothing was pasted.',
  'editor.paste.newer':
    'Pasted from a newer version. {count, plural, one {# field this version does not know was} other {# fields this version does not know were}} left out.',
  'editor.block.direction': 'Direction',
  'editor.block.direction.auto': 'Automatic',
  'editor.block.direction.ltr': 'Left to right',
  'editor.block.direction.rtl': 'Right to left',
  'editor.layout.label': 'This page',
  'editor.layout.default': 'My default',
  'editor.prefs.title': 'Editor',
  'editor.prefs.intro': 'How the page editor looks and what it does as you type.',
  'editor.prefs.perPage': 'Sets the default. Change one page from its own layout control.',
  'editor.prefs.saveFailed': 'This device could not save the change.',
  'editor.prefs.autoformat.group': 'Auto-format while typing',
  'editor.prefs.width': 'Page width',
  'editor.prefs.width.hint': 'How wide the text column is.',
  'editor.prefs.width.narrow': 'Narrow',
  'editor.prefs.width.wide': 'Wide',
  'editor.prefs.width.full': 'Full',
  'editor.prefs.textSize': 'Text size',
  'editor.prefs.textSize.hint':
    'How large the text is drawn in the editor. It changes the view, never the text the page stores.',
  'editor.prefs.textSize.small': 'Small',
  'editor.prefs.textSize.default': 'Default',
  'editor.prefs.textSize.large': 'Large',
  'editor.prefs.font': 'Font',
  'editor.prefs.font.hint': 'The typeface of the editor text.',
  'editor.prefs.font.system': 'System',
  'editor.prefs.font.serif': 'Serif',
  'editor.prefs.font.mono': 'Monospace',
  'editor.prefs.lineSpacing': 'Line spacing',
  'editor.prefs.lineSpacing.hint':
    'How much space sits between the lines of one paragraph. Paragraph spacing is set by the page.',
  'editor.prefs.lineSpacing.compact': 'Compact',
  'editor.prefs.lineSpacing.default': 'Default',
  'editor.prefs.lineSpacing.relaxed': 'Relaxed',
  'editor.prefs.digits.hint': 'How numbers are drawn on the page. The stored text never changes.',
  'editor.prefs.digits.typed': 'As typed',
  'editor.prefs.digits.latin': 'Latin',
  'editor.prefs.digits.arabic': 'Arabic-Indic',
  'editor.prefs.spellcheck': 'Spell check',
  'editor.prefs.spellcheck.hint': 'Underline misspelled words while you type.',
  'editor.prefs.autoformat.heading': 'Headings',
  'editor.prefs.autoformat.list': 'Lists',
  'editor.prefs.autoformat.quote': 'Quotes',
  'editor.prefs.autoformat.callout': 'Callouts',
  'editor.prefs.autoformat.code-fence': 'Code fences',
  'editor.prefs.autoformat.divider': 'Dividers',
  'editor.prefs.autoformat.inline-marks': 'Inline marks',
  'editor.prefs.autoformat.equation': 'Equations',
  'editor.prefs.autoformat.smart-punctuation': 'Smart punctuation',
  'editor.prefs.autoformat.heading.hint':
    'Turns "## " at the start of a line into a heading as you type.',
  'editor.prefs.autoformat.list.hint':
    'Turns "- " or "1. " at the start of a line into a list item as you type.',
  'editor.prefs.autoformat.quote.hint': 'Turns "> " at the start of a line into a quote as you type.',
  'editor.prefs.autoformat.callout.hint':
    'Turns "> [!note]" into a callout box as you type.',
  'editor.prefs.autoformat.code-fence.hint':
    'Turns three backticks into a code block as you type.',
  'editor.prefs.autoformat.divider.hint':
    'Turns three dashes alone on a line into a divider as you type.',
  'editor.prefs.autoformat.inline-marks.hint':
    'Turns **bold** and *italic* into formatted text as you type.',
  'editor.prefs.autoformat.equation.hint':
    'Turns $$ around a formula into a rendered equation as you type.',
  'editor.prefs.autoformat.smart-punctuation.hint':
    'Turns straight quotes and -- into typographic quotes and a dash as you type.',
}
