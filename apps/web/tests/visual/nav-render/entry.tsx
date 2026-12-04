import React from 'react'
import { createRoot } from 'react-dom/client'
import { RecentPinnedWidget } from '@/components/dashboard/RecentPinnedWidget'
import { NavHistoryBar } from '@/components/NavHistoryBar'
const q = new URLSearchParams(location.search)
const locale = q.get('lang') ?? 'en'
;(window as unknown as { __locale: string }).__locale = locale
document.documentElement.dir = locale === 'ar' ? 'rtl' : 'ltr'
document.documentElement.lang = locale
const now = Date.now()
const mk = (id: string, kind: string, path: string, title: string, n: number) => ({
  id,
  kind,
  path,
  title,
  openedAt: now - n,
})
const long =
  locale === 'ar'
    ? 'مقرر الأحياء الجزيئية المتقدمة وتطبيقاتها في الطب والهندسة الوراثية الحديثة'
    : 'Advanced molecular biology and its applications in medicine and genetic engineering'
const state = {
  v: 1,
  pinned: [
    mk('route:/review', 'route', '/review', locale === 'ar' ? 'المراجعة' : 'Review', 9000),
    mk('course:7', 'course', '/courses/course?id=7', long, 8000),
  ],
  recent: [
    mk(
      'lesson:12',
      'lesson',
      '/courses/lesson?id=12',
      locale === 'ar' ? 'درس 12' : 'Lesson 12',
      100,
    ),
    mk('route:/analytics', 'route', '/analytics', locale === 'ar' ? 'التحليلات' : 'Analytics', 200),
  ],
}
const empty = q.get('empty') === '1'
if (!empty) localStorage.setItem('lh-nav-recent-v1', JSON.stringify(state))
localStorage.setItem(
  'lh-nav-history-v1',
  JSON.stringify({
    v: 1,
    index: 1,
    entries: [
      { path: '/', at: 1, scrollY: 0 },
      { path: '/review', at: 2, scrollY: 0 },
      { path: '/analytics', at: 3, scrollY: 0 },
    ],
  }),
)
createRoot(document.getElementById('root')!).render(
  <div style={{ width: 420 }}>
    <NavHistoryBar />
    <RecentPinnedWidget />
  </div>,
)
