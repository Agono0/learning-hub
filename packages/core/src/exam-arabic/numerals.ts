/**
 * ARE-065: numerals inside exams. Question numbers, scores, timers and option markers follow the
 * user's setting or the profile's explicit choice, never the browser locale (spec 24.5).
 */
export type NumeralSystem = 'arabic-indic' | 'western'

const ARABIC_INDIC = ['٠', '١', '٢', '٣', '٤', '٥', '٦', '٧', '٨', '٩']

/** Rule: the profile wins, then the user setting; nothing reads navigator.language. */
export function numeralSystem(
  profileChoice: NumeralSystem | null,
  userChoice: NumeralSystem,
): { system: NumeralSystem; source: 'profile' | 'user' } {
  return profileChoice === null
    ? { system: userChoice, source: 'user' }
    : { system: profileChoice, source: 'profile' }
}

/** Rule: conversion is digit by digit, so a score of 12.5 keeps its separator. */
export function formatNumber(value: number, system: NumeralSystem): string {
  const western = String(value)
  if (system === 'western') return western
  return western.replace(/[0-9]/g, (digit) => ARABIC_INDIC[Number(digit)])
}

/** Rule: option markers follow the same system as the numbers around them. */
export function optionMarker(index: number, system: NumeralSystem): string {
  return `${formatNumber(index + 1, system)}.`
}

/** Rule: a timer reads right to left in Arabic but its digits are never reversed. */
export function formatTimer(seconds: number, system: NumeralSystem): string {
  const minutes = Math.floor(seconds / 60)
  const rest = seconds % 60
  const padded = rest < 10 ? `0${rest}` : String(rest)
  return `${formatNumber(minutes, system)}:${formatNumber(Number(padded), system).padStart(2, system === 'arabic-indic' ? '٠' : '0')}`
}
