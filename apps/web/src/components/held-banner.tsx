import React from 'react'
import { ltrRun, type CopyLang } from '@learning-hub/core/permissions/denial-copy'

/**
 * The banner shown on a held item (spec 11.33, PRM-378). It names the matter references and cannot
 * be dismissed: a hold stays until its owner releases it.
 */

export interface HeldBannerInput {
  readonly lang: CopyLang
  readonly matterRefs: readonly string[]
}

/** The banner text. Each matter reference is wrapped so it keeps its own direction. */
export function heldBannerText({ lang, matterRefs }: HeldBannerInput): string {
  const refs = matterRefs.map((ref) => ltrRun(ref)).join(lang === 'ar' ? '، ' : ', ')
  if (lang === 'ar') {
    return `هذا العنصر محفوظ بسبب تعليق قانوني. المراجع: ${refs}. لا يمكن حذفه حتى يُرفع التعليق.`
  }
  return `This item is held for a legal matter. Matter references: ${refs}. It cannot be deleted until the hold is released.`
}

export function HeldBanner({ lang, matterRefs }: HeldBannerInput) {
  return (
    <div role="status" aria-live="polite" lang={lang} dir={lang === 'ar' ? 'rtl' : 'ltr'} data-testid="held-banner">
      {heldBannerText({ lang, matterRefs })}
    </div>
  )
}
