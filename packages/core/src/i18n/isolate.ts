/**
 * Learning HUB: bidi isolation for user text shown inside translated chrome
 * (LAN-003). Display only: never applied to stored data.
 */
const FSI = '\u2068'
const PDI = '\u2069'

export function isolate(text: string): string {
  return `${FSI}${text}${PDI}`
}

export function stripIsolates(text: string): string {
  return text.replace(/[\u2068\u2069]/g, '')
}
