/**
 * Bidi isolates (U+2066 LRI, U+2067 RLI, U+2068 FSI, U+2069 PDI) wrap interpolated values in
 * Arabic strings so a Latin word or digit run cannot reorder the sentence around it. They are
 * correct product behaviour and invisible on screen, so a test that compares text compares it
 * with the marks removed. Use this for every assertion on rendered or translated Arabic that
 * contains an interpolated value, so the next interpolation does not break a test.
 */
export const stripBidi = (text: string): string => text.replace(/[\u2066-\u2069]/g, '')
