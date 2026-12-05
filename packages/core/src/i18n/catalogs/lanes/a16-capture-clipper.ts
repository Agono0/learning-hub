/**
 * Message keys owned by lane A16 for the web clipper (spec 17.01, CLP-001 to CLP-012). Add this
 * lane's keys here, in both locales, and nowhere else. Keys must be unique across the whole
 * catalog (tests/i18n-lanes.test.ts).
 */
export const en: Record<string, string> = {
  'capture.destination.dropped':
    'That destination was deleted, so the last one you used is selected.',
  'capture.outcome.saved': 'Saved to Reader',
  'capture.outcome.bookmarkOnly': 'Saved as bookmark only: page could not be read',
  'capture.outcome.noBackend': 'Not saved: no Learning HUB running',
  'capture.outcome.tooLarge': 'Page too large (over 5 MB)',
  'capture.outcome.couldNotRead': 'Could not read this page',
  'capture.outcome.cannotSave': 'Cannot save this page type',
  'capture.note.publicPage': 'Saved from the public page, not from what you see.',
  'capture.note.wallRespected': 'This page shows a wall, so only the visible text was saved.',
  'capture.note.archiveOptOut': 'This page asks not to be archived. It is saved for you only.',
  'capture.partial.paywall': 'Partial: this page showed a paywall',
  'capture.partial.signIn': 'Partial: this page asked you to sign in',
  'capture.install.allSites': 'All sites: needed to block any site you list.',
  'capture.sanitize.removed': 'Some parts of the page were removed before saving.',
  'capture.duplicate.suggest': 'You already saved this page. Open it, add another, or update it?',
  'capture.draft.emptyFront': 'Select some text first.',
  'capture.draft.emptyBack': 'Add a sentence for the back of the card.',
  'capture.permission.declarativeNetRequest': 'Block the sites you listed.',
  'capture.permission.declarativeNetRequestWithHostAccess':
    'Apply those blocks on the sites you listed.',
  'capture.permission.storage': 'Remember your list and your clip queue.',
  'capture.permission.alarms': 'End a focus session on time.',
  'capture.permission.tabs':
    'See the address of the open tab so the blocker can compare it with your list.',
  'capture.permission.contextMenus':
    'Add Save to Reader and Create flashcard to the right click menu.',
  'capture.permission.webNavigation': 'Notice when a page loads.',
  'capture.permission.allSites':
    'Read and change all your data on all websites. The blocker needs this to block any site you list.',
  'capture.permission.blockedPage': 'The blocked page can be opened from any site.',
  'highlight.pageChanged': 'Page changed since you highlighted this.',
}
