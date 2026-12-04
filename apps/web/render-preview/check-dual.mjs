import path from 'node:path'
import { chromium } from 'playwright'
const url = 'file://' + path.join(import.meta.dirname, 's4.html')
const b = await chromium.launch({ executablePath: '/usr/bin/google-chrome' })
for (const w of [360, 640, 768, 1024, 1280]) {
  const p = await (
    await b.newContext({ viewport: { width: w, height: 800 }, reducedMotion: 'reduce' })
  ).newPage()
  await p.goto(url + '?lang=en#/dual-coding')
  await p.waitForTimeout(800)
  const opts = await p.$$eval('select option', (o) => o.map((x) => x.value))
  for (const v of opts) {
    await p.selectOption('select', v)
    await p.waitForTimeout(300)
    const r = await p.evaluate(() => {
      const els = [...document.querySelectorAll('[style*="--node-x"]')]
      const rs = els.map((e) => {
        const r = e.getBoundingClientRect()
        return {
          t: e.innerText.slice(0, 20).replace(/\n/g, ' '),
          l: r.left,
          r: r.right,
          tp: r.top,
          bt: r.bottom,
          sh: e.scrollHeight,
          ch: e.clientHeight,
        }
      })
      const cont = els[0]?.parentElement.getBoundingClientRect()
      let ov = [],
        clip = []
      for (let i = 0; i < rs.length; i++) {
        const a = rs[i]
        if (
          cont &&
          (a.l < cont.left - 1 ||
            a.r > cont.right + 1 ||
            a.tp < cont.top - 1 ||
            a.bt > cont.bottom + 1)
        )
          clip.push(a.t)
        for (let j = i + 1; j < rs.length; j++) {
          const c = rs[j]
          if (a.l < c.r && c.l < a.r && a.tp < c.bt && c.tp < a.bt) ov.push(a.t + ' x ' + c.t)
        }
        const inner = els[i].querySelector('.line-clamp-2')
        if (inner && inner.scrollHeight > inner.clientHeight + 1) clip.push('textclamp:' + a.t)
      }
      return { n: rs.length, ov, clip, h: cont && cont.height }
    })
    console.log(w, v, JSON.stringify(r))
  }
}
await b.close()
