/**
 * Message keys owned by lane l23-original-ideas: the text display surface
 * (spec 23 original ideas OI-T1, OI-D4, OI-X2). Both locales live here and
 * nowhere else; keys must be unique across the whole catalog
 * (tests/i18n-lanes.test.ts).
 */
export const en: Record<string, string> = {
  'l23.page.title': 'Text display',
  'l23.page.intro':
    'Reading surfaces for Arabic text: how much vocalization a card shows, how large marks render, and what this device can display.',

  'l23.vocalization.title': 'Vocalization density',
  'l23.vocalization.intro':
    'Density is a property of you and this card, not of the deck. Your history records the density each attempt used.',
  'l23.vocalization.full': 'Full marks',
  'l23.vocalization.core': 'Core marks only',
  'l23.vocalization.none': 'No marks',
  'l23.vocalization.sampleCaption': 'Sample card at the chosen density',
  'l23.vocalization.coreNote': 'Core keeps only the marks that change the reading.',
  'l23.vocalization.provisional': 'suggested',

  'l23.marks.title': 'Large marks',
  'l23.marks.intro':
    'Make the marks bigger without zooming the whole page. The line height grows to fit, so nothing clips.',
  'l23.marks.scale': 'Mark size',
  'l23.marks.preview': 'Preview the hardest cases',
  'l23.marks.contrastOk': 'The mark color is easy to read on this background.',
  'l23.marks.contrastFail':
    'The mark color is hard to read on this background. Pick a darker mark color.',
  'l23.marks.clamped': 'This font cannot draw marks that large, so the size was reduced.',
  'l23.marks.lineHeight': 'Line height grows to fit the marks',

  'l23.probe.title': 'What this device can display',
  'l23.probe.intro':
    'A one-time check of the text capabilities of this device. If one is missing, the app switches to a documented fallback.',
  'l23.probe.rerun': 'Run the check again',
  'l23.probe.runtime': 'Runtime',
  'l23.probe.state.supported': 'supported',
  'l23.probe.state.missing': 'missing',
  'l23.probe.state.unknown': 'not measurable here',
  'l23.probe.fallback': 'Fallback in use',
  'l23.probe.capability.bidi-isolates': 'Bidirectional text isolates',
  'l23.probe.capability.font-mark-positioning': 'Font mark positioning',
  'l23.probe.capability.input-composition-events': 'Input composition events',
}
