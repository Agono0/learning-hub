/**
 * Message keys owned by lane l23-original-ideas: the text display surface
 * (spec 23 original ideas OI-T1, OI-D4, OI-X2). Both locales live here and
 * nowhere else; keys must be unique across the whole catalog
 * (tests/i18n-lanes.test.ts).
 */
export const en: Record<string, string> = {
  'ideas.page.title': 'Ideas',
  'ideas.page.subtitle': 'Capture, combine, interrogate, and let stale ideas resurface themselves.',
  'ideas.capture.placeholder': 'Capture an idea…',
  'ideas.empty.title': 'No ideas yet',
  'ideas.empty.body': 'Capture your first seed above — every project started as a messy thought.',
  'ideas.tags.label': 'Tags',
  'ideas.tags.clear': 'Clear',
  'ideas.resurface': 'Resurface',
  'ideas.brainwriting.title': 'Brainwriting session',
  'ideas.brainwriting.topicLabel': 'Topic',
  'ideas.brainwriting.topicPlaceholder': 'Topic…',
  'ideas.brainwriting.linesLabel': 'Your ideas, one per line',
  'ideas.brainwriting.linesPlaceholder':
    'Your ideas, one per line…\nI will add different angles (deduped against yours).',
  'ideas.brainwriting.roundsLabel': 'Your own 6-3-5 rounds, one idea per line',
  'ideas.brainwriting.roundsPlaceholder':
    'No chatbot either? Paste your own 6-3-5 rounds here, one idea per line — the same dedupe merge runs on them.',
  'ideas.copyClose': 'Copy & close',

  'l23.page.title': 'Text display',
  'l23.page.intro': 'Vocalization, large marks and what this device can measure, on one page.',
  'l23.vocalization.title': 'Vocalization density',
  'l23.vocalization.intro':
    "How many of a card's marks are drawn: every mark, only the core ones, or none at all.",
  'l23.vocalization.full': 'Full',
  'l23.vocalization.core': 'Core only',
  'l23.vocalization.none': 'None',
  'l23.vocalization.sampleCaption':
    'A demo card at the density you chose, drawn by the projection engine.',
  'l23.vocalization.coreNote':
    'Core marks are the ones that change the word; the full setting draws the rest.',
  'l23.marks.title': 'Large marks',
  'l23.marks.intro':
    'Marks grow without zooming the whole page. The samples below are the worst case for a line.',
  'l23.marks.scale': 'Mark scale',
  'l23.marks.lineHeight': 'Line height',
  'l23.marks.contrastOk': 'Mark colour passes contrast against the page.',
  'l23.marks.contrastFail': 'Mark colour fails contrast against the page.',
  'l23.marks.preview': 'Worst-case marks at this scale',
  'l23.probe.title': 'Capability probe',
  'l23.probe.intro':
    'Measured on this device. A missing capability selects the fallback shown below.',
  'l23.probe.fallback': 'Fallback in use',
  'l23.probe.rerun': 'Run the probe again',
  'l23.probe.capability.bidi-isolates': 'Bidirectional isolates',
  'l23.probe.capability.font-mark-positioning': 'Font mark positioning',
  'l23.probe.capability.input-composition-events': 'Composition events',
  'l23.probe.state.supported': 'Supported',
  'l23.probe.state.missing': 'Missing',
  'l23.probe.state.unknown': 'Unknown',
}
