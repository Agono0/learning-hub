/**
 * Message keys owned by lane A16 for the Scanning section of Settings → Capture and the scan
 * defaults (spec 17.07 CST-006, CAP-17). Add this lane's keys here, in both locales, and nowhere
 * else. Keys must be unique across the whole catalog (tests/i18n-lanes.test.ts).
 */
export const en: Record<string, string> = {
  'capture.scan.settings.title': 'Scanning',
  'capture.scan.settings.order': 'Language order',
  'capture.scan.settings.orderHint':
    'The first language is tried first. Mixed detection follows the last one.',
  'capture.scan.settings.orderValue': '{order}, then mixed detection',
  'capture.scan.settings.orderNone': 'Mixed detection',
  'capture.scan.settings.empty': 'No language chosen. Scans use mixed detection.',
  'capture.scan.settings.add': 'Add a language',
  'capture.scan.settings.addAction': 'Add',
  'capture.scan.settings.remove': 'Remove {language}',
  'capture.scan.settings.earlier': 'Move {language} earlier',
  'capture.scan.settings.later': 'Move {language} later',
  'capture.scan.settings.handwriting': 'Handwriting by default',
  'capture.scan.settings.handwritingOn': 'On',
  'capture.scan.settings.handwritingOff': 'Off',
  'capture.scan.settings.keepImage': 'Keep the image',
  'capture.scan.settings.keepValueOn': 'The image is kept',
  'capture.scan.settings.keepValueOff': 'The image is not kept',
  'capture.scan.settings.keepLocked': 'The image is always kept for handwriting.',
  'capture.scan.settings.packValue': '{language}: not installed, {size}',
  'capture.scan.settings.newScansOnly':
    'A change applies to the next scan. A scan already started keeps its own settings.',
  'capture.scan.registry.languages.label': 'Scan language order',
  'capture.scan.registry.languages.description':
    'Languages a scan tries first, in order. Mixed detection follows.',
  'capture.scan.registry.handwriting.label': 'Scan handwriting by default',
  'capture.scan.registry.handwriting.description':
    'Starts new scans in handwriting mode. Handwriting is read less accurately than printed text.',
  'capture.scan.registry.keepImage.label': 'Keep the scanned image',
  'capture.scan.registry.keepImage.description':
    'Keeps the photo with its text. It is always kept for handwriting.',
  // S22: the scan tab, the codes/history/QR panel and the camera panel on /capture/share
  // (were English literals while the lanes were closed to those slices).
  'capture.scan.tab.scan': 'Scan a code',
  'capture.scan.tab.extras': 'Codes: history and QR',
  'capture.scan.camera.hint':
    'Point the camera at a printed code. It is read on this device. Nothing is opened or looked up.',
  'capture.scan.camera.view': 'Camera view',
  'capture.scan.camera.open': 'Open camera',
  'capture.scan.camera.stop': 'Stop camera',
  'capture.scan.camera.torchOn': 'Torch on',
  'capture.scan.camera.torchOff': 'Torch off',
  'capture.scan.camera.error':
    'The camera could not be opened. Type or paste the code below instead.',
  'capture.scan.camera.unsupported':
    'This browser cannot read codes with the camera. Type or paste the code below.',
  'capture.scan.code.input': 'Type or paste the code',
  'capture.scan.code.type': 'Type: {type}',
  'capture.scan.code.save': 'Save this scan',
  'capture.scan.code.queueFull': 'The queue on this device is full. Nothing was saved.',
  'capture.scan.code.storeRefused': 'This device could not store it. Copy the code and try again.',
  'capture.scan.extras.readTitle': 'Read a code',
  'capture.scan.extras.input': 'Type or paste a code',
  'capture.scan.extras.readAction': 'Read this code',
  'capture.scan.extras.decoded': 'Decoded: {kind}.',
  'capture.scan.extras.decodedBlocked': 'Decoded: a blocked payload. Nothing was kept.',
  'capture.scan.extras.contactNote':
    'Shown as text only. It is not read into a contact and nothing is added to your contacts.',
  'capture.scan.extras.noteTitle': 'Note title',
  'capture.scan.extras.saveNote': 'Save as a note',
  'capture.scan.extras.savedNote': 'Saved a note titled {title}.',
  'capture.scan.extras.lookup': 'Look it up',
  'capture.scan.extras.lookupNote':
    'Nothing is looked up unless you tap "Look it up", which opens a book site in a new tab.',
  'capture.scan.extras.historyTitle': 'Scan history',
  'capture.scan.extras.historyEmpty': 'No scans yet on this device.',
  'capture.scan.extras.historyClear': 'Clear scan history',
  'capture.scan.extras.historyCleared': 'Scan history cleared.',
  'capture.scan.extras.historyRemove': 'Remove',
  'capture.scan.extras.historyRemoved': 'Scan removed from the history.',
  'capture.scan.qr.title': 'Create a QR code',
  'capture.scan.qr.hint':
    'Make a code for a link so someone can scan it. It is made on this device and nothing is sent anywhere.',
  'capture.scan.qr.input': 'Link to encode',
  'capture.scan.qr.create': 'Create code',
  'capture.scan.qr.usePage': "Use this page's link",
  'capture.scan.qr.invalidLink': 'Enter a web link that starts with http:// or https://.',
  'capture.scan.qr.tooLong': 'That link is too long for a code. The limit is {max} bytes.',
  'capture.scan.qr.imageLabel': 'QR code for {link}',
  'capture.scan.qr.description':
    '{size} by {size} modules, version {version}, error correction level {level}.',
  'capture.scan.cards.title': 'Scan to cards',
  'capture.scan.cards.limit': 'up to {max, number} per page',
  'capture.scan.cards.input': 'Text from the scan',
  'capture.scan.cards.inputHint':
    'Paste what the scanner read. Each accepted card keeps the image region it came from.',
  'capture.scan.cards.pageId': 'Page id',
  'capture.scan.cards.loadDecks': 'Load decks',
  'capture.scan.cards.deck': 'Deck',
  'capture.scan.cards.deckChoose': 'Choose a deck',
  'capture.scan.cards.empty': 'No scan yet. Paste the text and the candidates appear here.',
  'capture.scan.cards.emptyAll': 'Every candidate on this page was rejected or accepted.',
  'capture.scan.cards.noneFound':
    'Nothing in this text looked worth a card. A definition, a reason or a number gives the extractor something to work with.',
  'capture.scan.cards.makeCard': 'Make a card',
  'capture.scan.cards.makeCloze': 'Make a cloze',
  'capture.scan.cards.reject': 'Not this one',
  'capture.scan.cards.accepted': 'Accepted: {text}',
  'capture.scan.cards.cloze': 'Cloze from the whole sentence: {text}',
  'capture.scan.cards.left':
    '{n, plural, one {One candidate left on this page. The rejection lasts for this page only.} other {# left on this page. The rejection lasts for this page only.}}',
  'capture.scan.cards.ready': '{n, plural, one {# card ready} other {# cards ready}}',
  'capture.scan.cards.back': 'Back',
  'capture.scan.cards.type.basic': 'Basic',
  'capture.scan.cards.type.cloze': 'Cloze',
  'capture.scan.cards.remove': 'Remove',
  'capture.scan.cards.save': 'Save to deck',
  'capture.scan.cards.deckFirst': 'Choose a deck first.',
  'capture.scan.cards.saved': '{n, plural, one {# card saved} other {# cards saved}}',
  'capture.scan.cards.savedStatus': 'Saved to the deck.',
}
