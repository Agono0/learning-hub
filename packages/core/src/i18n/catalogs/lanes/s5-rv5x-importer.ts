/**
 * Message keys owned by section 5's S5-RV5x slice: the document importer that keeps a book's structure.
 *
 * One key, and it is the line the contents sheet shows under its title, because the sheet now lists the headings
 * inside each chapter as well as the chapters themselves and a reader who sees more rows than there are chapters
 * deserves to be told what the extra rows are. Add this lane's keys here, in both locales, and nowhere else. Keys must
 * be unique across the whole catalog (tests/i18n-lanes.test.ts).
 */
export const en: Record<string, string> = {
  's5-rv5x-importer.contents.sectionCount': 'Sections: {count}',
}
