/**
 * Message keys owned by the connection pill (`apps/web/src/components/ReachabilityBanner.tsx`).
 *
 * `reachabilityBanner.offline` and `reachabilityBanner.unreachable` are not free names: they are the
 * keys `bannerMessage` in `apps/web/src/lib/reachability.ts` returns, so the catalog has to carry
 * exactly those names or the module's answer names a string nobody has.
 *
 * The three counted messages are MF1 plurals because the count is a number inside a sentence. Arabic
 * needs zero/one/two/few/many/other where English needs one/other, and a singular/plural ternary
 * cannot express a dual, so the words have to live in a catalog rather than in a conditional.
 *
 * Read by the lead of the peer Instinct under delegation, not by a native Arabic reviewer chosen by the repo owner.
 * The strings are pinned by tests so a change to them is visible, not because those tests make them
 * right.
 */
export const en: Record<string, string> = {
  'reachabilityBanner.offline':
    'You are offline. Page saves are kept and sent when the connection comes back. Anything else fails until it does.',
  'reachabilityBanner.unreachable':
    'Cannot reach the server. Page saves are kept until it answers. Anything else fails until it does.',
  'reachabilityBanner.offline.waiting':
    '{count, plural, one {You are offline. # change is waiting and will be sent when the connection comes back.} other {You are offline. # changes are waiting and will be sent when the connection comes back.}}',
  'reachabilityBanner.unreachable.waiting':
    '{count, plural, one {Cannot reach the server. # change is waiting.} other {Cannot reach the server. # changes are waiting.}}',
  'reachabilityBanner.sending':
    '{count, plural, one {Sending # waiting change…} other {Sending # waiting changes…}}',
}

export const ar: Record<string, string> = {
  'reachabilityBanner.offline':
    'أنت غير متصل. تُحفظ تغييرات الصفحات وتُرسل عند عودة الاتصال، وما عدا ذلك يفشل حتى يعود.',
  'reachabilityBanner.unreachable':
    'تعذّر الوصول إلى الخادم. تُحفظ تغييرات الصفحات حتى يستجيب، وما عدا ذلك يفشل حتى يستجيب.',
  'reachabilityBanner.offline.waiting':
    '{count, plural, zero {أنت غير متصل. لا توجد تغييرات في الانتظار.} one {أنت غير متصل. تغيير واحد في الانتظار وسيُرسل عند عودة الاتصال.} two {أنت غير متصل. تغييران في الانتظار وسيُرسلان عند عودة الاتصال.} few {أنت غير متصل. # تغييرات في الانتظار وستُرسل عند عودة الاتصال.} many {أنت غير متصل. # تغييرًا في الانتظار وستُرسل عند عودة الاتصال.} other {أنت غير متصل. # تغيير في الانتظار وستُرسل عند عودة الاتصال.}}',
  'reachabilityBanner.unreachable.waiting':
    '{count, plural, zero {تعذّر الوصول إلى الخادم. لا توجد تغييرات في الانتظار.} one {تعذّر الوصول إلى الخادم. تغيير واحد في الانتظار.} two {تعذّر الوصول إلى الخادم. تغييران في الانتظار.} few {تعذّر الوصول إلى الخادم. # تغييرات في الانتظار.} many {تعذّر الوصول إلى الخادم. # تغييرًا في الانتظار.} other {تعذّر الوصول إلى الخادم. # تغيير في الانتظار.}}',
  'reachabilityBanner.sending':
    '{count, plural, zero {لا توجد تغييرات في الانتظار.} one {جارٍ إرسال تغيير واحد في الانتظار…} two {جارٍ إرسال تغييرين في الانتظار…} few {جارٍ إرسال # تغييرات في الانتظار…} many {جارٍ إرسال # تغييرًا في الانتظار…} other {جارٍ إرسال # تغيير في الانتظار…}}',
}
