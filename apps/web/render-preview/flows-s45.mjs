#!/usr/bin/env node
/**
 * S45 runner: photographs s45-entry.tsx once per route, width and theme, in Arabic RTL.
 *   node render-preview/build.mjs s45
 *   node render-preview/shoot-s45.mjs --out DIR [--only /weekly,/cards] [--themes light,dark]
 * Writes DIR/<route>-<width>-<theme>-ar.png and appends probes to DIR/report.jsonl.
 */
import fs from 'node:fs'
import path from 'node:path'
import { chromium } from 'playwright'

const arg = (n, d) => {
  const i = process.argv.indexOf(`--${n}`)
  return i > 0 ? process.argv[i + 1] : d
}
const out = arg('out', '/tmp/s45-shots')
const only = arg('only', '')
const themes = arg('themes', 'light,dark').split(',')
const widths = arg('widths', '360,1280').split(',').map(Number)
const lang = arg('lang', 'ar')
const dir = lang === 'ar' ? 'rtl' : 'ltr'
const src = fs.readFileSync(path.join(import.meta.dirname, 's45-entry.tsx'), 'utf8')
let routes = [...src.matchAll(/^ {2}'(\/[^']*)': P\d+,/gm)].map((m) => m[1])
if (only) routes = routes.filter((r) => only.split(',').includes(r))
fs.mkdirSync(out, { recursive: true })
const page0 = 'file://' + path.join(import.meta.dirname, 's45.html')
const browser = await chromium.launch({
  executablePath: process.env.BROWSER_RENDER_CHROME || '/usr/bin/google-chrome',
})

const FLOWS = {
  '/zpd': {
    pre: [
      ['radio'],
      ['btn', 'أرسل الإجابة المستقلة'],
      ['shot', 'pre'],
      ['btn', 'تابع إلى التعلم بالوساطة'],
      ['btn', 'تلميح'],
      ['btn', 'Hint'],
      ['shot', 'mediated-hint'],
      ['radio'],
      ['btn', 'ثبّت الحل بالوساطة'],
      ['shot', 'mediated'],
      ['btn', 'انتقل إلى الاختبار البعدي'],
      ['radio'],
      ['btn', 'ثبّت تقييم الاختبار البعدي'],
      ['shot', 'post'],
      ['btn', 'رادار ZPD'],
      ['shot', 'radar'],
      ['btn', 'بوتقة مسافة النقل'],
      ['radio'],
      ['btn', 'تحقق من حل النقل'],
      ['shot', 'transfer'],
      ['btn', 'حزمة FSRS-6 بالوساطة'],
      ['btn', 'صدّر الحزمة'],
      ['btn', 'تمت مزامنة'],
      ['shot', 'deck'],
    ],
  },
  '/equilibrium': { tabs: ['٢. رسم الاتساق', '٣. بوتقة معايرة بريير', '٤. بطاقات FSRS المعرفية'] },
  '/flexibility': {
    tabs: ['٢. بوتقة القبعات الست', '٣. فخاخ التحيز الاختزالي', '٤. بطاقات FSRS للنقل'],
  },
  '/epistemic': { tabs: ['٢. رسم شبكة التواقع', '٣. الفضاء المعرفي', '٤. معالجة الفجوة'] },
  '/deliberate': { tabs: ['تدريبات العجز', 'بوتقة', 'تصنيف الأخطاء', 'حزمة'] },
  '/contrasting': { tabs: ['٢. اخترع', 'Telling', '٤. النقل البعيد'] },
  '/generation': { tabs: ['مصفوفة بيورك', 'بوتقة الاختبار', 'حزمة FSRS'] },
}
const DENY = /إعادة ضبط|مسح|إغلاق|Reset|Close|حذف/
async function clickVisible(page, max) {
  const btns = page.locator('button:visible:not([disabled])')
  const n = Math.min(await btns.count(), 60)
  let done = 0
  for (let i = 0; i < n && done < max; i++) {
    const b = btns.nth(i)
    const txt = ((await b.innerText().catch(() => '')) || '').trim()
    if (DENY.test(txt) || txt.length === 0) continue
    await b.click({ timeout: 800 }).catch(() => {})
    await page.waitForTimeout(80)
    done++
  }
}
const report = []
for (const route of routes) {
  const flow = FLOWS[route]
  if (!flow) continue
  for (const width of widths)
    for (const theme of themes) {
      const ctx = await browser.newContext({ viewport: { width, height: 800 } })
      const page = await ctx.newPage()
      const errors = []
      page.on('pageerror', (e) => errors.push(String(e.message).slice(0, 200)))
      await page.addInitScript(
        ({ t, l, d }) => {
          try {
            window.localStorage.setItem('language.locale', JSON.stringify(l))
          } catch (e) {}
          document.addEventListener('DOMContentLoaded', () => {
            document.documentElement.classList.toggle('dark', t === 'dark')
            document.documentElement.lang = l
            document.documentElement.dir = d
          })
        },
        { t: theme, l: lang, d: dir },
      )
      await page.goto(`${page0}#${route}`)
      await page.waitForTimeout(900)
      const base = route.replace(/\W+/g, '_').replace(/^_/, '')
      const shot = async (name) => {
        const text = await page.evaluate(() => document.getElementById('root')?.innerText || '')
        const latin = text
          .split('\n')
          .map((l) => l.trim())
          .filter((l) => l.length > 2 && /[A-Za-z]/.test(l) && !/[؀-ۿ]/.test(l))
        const sw = await page.evaluate(() => [
          document.documentElement.scrollWidth,
          document.documentElement.clientWidth,
        ])
        const f = `${base}-${name}-${width}-${theme}.png`
        // Wait for the vendored faces before the pixels are taken (#8044): a shot that races
        // the font load is the right family at the wrong weight, which looks entirely right.
        await page.evaluate(() => document.fonts.ready)
        await page.screenshot({ path: path.join(out, f), fullPage: true })
        fs.appendFileSync(
          path.join(out, 'flows.jsonl'),
          JSON.stringify({
            route,
            name,
            width,
            theme,
            file: f,
            sideways: sw[0] > sw[1],
            errors: errors.slice(0, 3),
            latin: latin.slice(0, 60),
          }) + '\n',
        )
        console.log(f, 'latin', latin.length, errors.length ? 'ERR ' + errors[0] : '')
      }
      if (flow.pre) {
        for (const [k, a] of flow.pre) {
          if (k === 'shot') await shot(a)
          else if (k === 'radio')
            await page
              .locator('[role=radio]:visible:not([disabled])')
              .first()
              .click({ timeout: 800 })
              .catch(() => {})
          else
            await page
              .locator('button:visible:not([disabled])', { hasText: a })
              .first()
              .click({ timeout: 800 })
              .catch(() => {})
          await page.waitForTimeout(120)
        }
      } else {
        await clickVisible(page, 10)
        await shot('t0')
        let i = 1
        for (const tab of flow.tabs) {
          await page
            .locator('button:visible', { hasText: tab })
            .first()
            .click({ timeout: 800 })
            .catch(() => {})
          await page.waitForTimeout(150)
          await clickVisible(page, 8)
          await shot('t' + i++)
        }
      }
      await ctx.close()
    }
}
await browser.close()
