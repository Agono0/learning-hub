import path from 'node:path'
import { chromium } from 'playwright'
const route = process.argv[2],
  w = +process.argv[3] || 360
const b = await chromium.launch({ executablePath: '/usr/bin/google-chrome' })
const p = await b.newPage({ viewport: { width: w, height: 800 } })
await p.addInitScript(() => {
  localStorage.setItem('language.locale', '"ar"')
  document.addEventListener('DOMContentLoaded', () => {
    document.documentElement.classList.add('dark')
    document.documentElement.lang = 'ar'
    document.documentElement.dir = 'rtl'
  })
})
await p.goto('file://' + path.resolve('render-preview/s45.html') + '#' + route)
await p.waitForTimeout(900)
console.log(
  JSON.stringify(
    await p.evaluate(() => {
      const cw = document.documentElement.clientWidth
      return [...document.querySelectorAll('#root *')]
        .filter((e) => {
          const r = e.getBoundingClientRect()
          return r.right > cw + 0.5 || r.left < -0.5
        })
        .slice(0, 8)
        .map((e) => ({
          t: e.tagName,
          c: String(e.className).slice(0, 110),
          l: Math.round(e.getBoundingClientRect().left),
          r: Math.round(e.getBoundingClientRect().right),
          x: (e.textContent || '').slice(0, 40),
        }))
    }),
    null,
    1,
  ),
)
await b.close()
