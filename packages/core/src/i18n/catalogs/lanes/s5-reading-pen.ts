/**
 * Message keys owned by lane s5-reading-pen for the pen settings sheet at /reading/pen (spec 18/32
 * PEN-001, PEN-003, PEN-006, PEN-007). Keys are prefixed `pen.`. Add this lane's keys here, in both
 * locales, and nowhere else. Arabic is short and in plain Egyptian.
 */
export const en: Record<string, string> = {
  'pen.title': 'Pen settings',
  'pen.description': 'Set how a pen, a finger and a mouse draw on this device.',
  'pen.back': 'Back to reading',
  'pen.intro': 'Pressure, tilt, hand and smoothing for the ink you draw on a page.',
  'pen.open': 'Open pen settings',
  'pen.close': 'Close pen settings',
  'pen.perDevice': 'These settings belong to this device only.',
  'pen.pad.title': 'Test pad',
  'pen.pad.label': 'Test pad: draw here to see the settings at work',
  'pen.pad.hint': 'Draw here to try your settings.',
  'pen.pad.clear': 'Clear the pad',
  'pen.curve.title': 'Pressure curve',
  'pen.curve.light': 'Light',
  'pen.curve.normal': 'Normal',
  'pen.curve.firm': 'Firm',
  'pen.curve.custom': 'Custom',
  'pen.curve.custom.label': 'Custom curve strength',
  'pen.tilt.title': 'Tilt shading',
  'pen.tilt.note': 'A tilted pen draws lighter, like the side of a pencil.',
  'pen.hand.title': 'Writing hand',
  'pen.hand.left': 'Left',
  'pen.hand.right': 'Right',
  'pen.smooth.title': 'Smoothing',
  'pen.smooth.note':
    'Higher smoothing steadies the line and can lag a little. Raw keeps every point.',
  'pen.smooth.pen': 'Pen',
  'pen.smooth.highlighter': 'Highlighter',
  'pen.smooth.raw': 'Raw',
  'pen.hover.title': 'Hover ring',
  'pen.hover.note': 'Show the pen size above the page when your pen hovers. Nothing depends on it.',
  'pen.finger.title': 'Finger and mouse width',
  'pen.finger.constant': 'Constant',
  'pen.finger.speed': 'By speed',
  'pen.finger.note': 'By speed draws thinner when you move fast. A pen always uses pressure.',
}
