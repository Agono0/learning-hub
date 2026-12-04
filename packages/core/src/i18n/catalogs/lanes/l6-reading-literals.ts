/**
 * Message keys owned by lane l6-reading-literals for the words the /reading page, the library panel,
 * the layout corner sentence and the font options used to type in JSX. Keys are prefixed `l6x.`.
 * Add this lane's keys here, in both locales, and nowhere else.
 */
export const en: Record<string, string> = {
  'l6x.page.addSource': 'Add source',
  'l6x.page.dailyResurfacing': 'Daily resurfacing',
  'l6x.page.noResurface': 'No highlights to resurface.',
  'l6x.page.pickPrefix': 'Pick a source on the left, or click',
  'l6x.page.pickSuffix': 'to import a PDF,',
  'l6x.lib.title': 'Reading library, by priority',
  'l6x.lib.loading': 'Loading library…',
  'l6x.lib.loadError': 'Could not load the library.',
  'l6x.lib.moreError': 'Could not load more. Loaded sources are unchanged.',
  'l6x.lib.end': 'End of matching sources.',
  'l6x.lib.rowSummary': '{kind} · {percent}% · priority {priority} · {status}',
  'l6x.kind.pdf': 'PDF',
  'l6x.kind.epub': 'EPUB',
  'l6x.kind.article': 'Article',
  'l6x.kind.paste': 'Pasted text',
  'l6x.kind.youtube': 'YouTube',
  'l6x.kind.markdown': 'Markdown',
  'l6x.status.queued': 'Queued',
  'l6x.status.unread': 'Unread',
  'l6x.status.finished': 'Finished',
  'l6x.status.reading': 'Reading',
  'l6x.status.done': 'Done',
  // A value the catalog does not know still reads as a word, never as its key or raw enum.
  'l6x.kind.other': 'Other',
  'l6x.status.other': 'Other',
  'l6x.corner.sentence.left': 'Marks sit on the left edge.',
  'l6x.corner.sentence.right': 'Marks sit on the right edge.',
  'l6x.font.arabic-naskh': 'Arabic Naskh',
  'l6x.font.arabic-sans': 'Arabic Sans',
  'l6x.font.serif': 'Serif',
  'l6x.font.sans': 'Sans',
  'l6x.font.dyslexic': 'Dyslexia-friendly',
}
