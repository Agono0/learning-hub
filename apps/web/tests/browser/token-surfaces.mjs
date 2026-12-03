export default {
  entry: 'apps/web/tests/browser/entries/token-surfaces.tsx',
  viewport: { width: 840, height: 400 },
  steps: [
    {
      name: 'the panel renders at all, and the progress bar paints',
      run: async ({ page, check }) => {
        const errs = await page.$$eval('#render-error', (ns) => ns.map((n) => n.textContent))
        check(errs.length === 0, `the component threw: ${errs.join(' | ').slice(0, 300)}`)
        const sections = await page.$$('#en section, #ar section')
        check(sections.length === 2, `rendered ${sections.length} sections, expected 2`)
        if (sections.length === 2) {
          for (const id of ['en', 'ar']) {
            const bar = await page.$eval(`#${id} [role="progressbar"]`, (n) => {
              const fillEl = n.firstElementChild
              return {
                track: getComputedStyle(n).backgroundColor,
                fill: fillEl ? getComputedStyle(fillEl).backgroundColor : 'none',
              }
            })
            check(bar.track !== 'rgba(0, 0, 0, 0)', `${id}: the track painted nothing (${bar.track})`)
            check(
              bar.fill !== 'rgba(0, 0, 0, 0)' && bar.fill !== 'none',
              `${id}: the fill painted nothing (${bar.fill})`,
            )
          }
          const dir = await page.$eval('#ar section', (n) => getComputedStyle(n).direction)
          check(dir === 'rtl', `arabic panel direction is ${dir}`)
        }
      },
    },
  ],
}
