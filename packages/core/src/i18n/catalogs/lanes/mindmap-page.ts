/**
 * Message keys for the Mind Map page (apps/web/app/mindmap/page.tsx). Add this file's keys here, in
 * both locales, and nowhere else.
 *
 * Left English on purpose: the map titles and the markdown outline are the user's own content, and
 * the default title a new map is created with ('New Mind Map', 'New Concept Map') is stored as data
 * rather than painted as copy.
 */
export const en: Record<string, string> = {
  'mindmap.page.title': 'Mind Maps',
  'mindmap.page.subtitle':
    'Visualize concept structures, explore knowledge hierarchies, and generate flashcards directly into your review queue.',
  'mindmap.page.newMap': 'New Map',
  'mindmap.page.generateCards': 'Generate Cards',
  'mindmap.page.interactiveStudio': 'Interactive Studio',
  'mindmap.page.classicEditor': 'Classic Editor',
  'mindmap.page.selectedMap': 'Selected Map:',
  'mindmap.page.new': 'New',
  'mindmap.page.delete': 'Delete',
  'mindmap.page.savedMaps': 'Saved Maps',
  'mindmap.page.deleteMap': 'Delete map',
  'mindmap.page.empty': 'No saved mind maps yet.',
  'mindmap.page.titlePlaceholder': 'Mind map title…',
  'mindmap.page.visualGraph': 'Visual Graph',
  'mindmap.page.outlineMarkdown': 'Outline Markdown',
  'mindmap.page.outlineHint':
    'Write or paste your concepts in Markdown nested lists. Indent subtopics with 2 spaces.',
  'mindmap.page.generateFlashcards': 'Generate Flashcards',
  'mindmap.page.exportDescription':
    'Extract high-yield definition cards and subtopic recall cards directly into one of your spaced repetition decks.',
  'mindmap.page.selectDeck': 'Select target deck:',
  'mindmap.page.close': 'Close',
  'mindmap.page.generating': 'Generating…',
  'mindmap.page.deleteTitle': 'Delete this mind map?',
  'mindmap.page.deleteBody':
    'The map and its nodes are permanently removed. This cannot be undone.',
  'mindmap.page.keepMap': 'Keep map',
  'mindmap.page.exportCreated':
    '{count, plural, one {Created # flashcard in your deck} other {Created # flashcards in your deck}}.',
  'mindmap.page.exportSkipped':
    '{count, plural, one { (# already in this deck was kept as-is)} other { (# already in this deck were kept as-is)}}',
  'mindmap.page.exportNone':
    '{count, plural, one {No new cards - all # is already in this deck.} other {No new cards - all # are already in this deck.}}',
}
