export default {
  entry: 'apps/web/tests/browser/entries/property-type-options.tsx',
  viewport: { width: 700, height: 460 },
  steps: [
    {
      name: 'arabic picker runs right to left with Arabic labels',
      run: async ({ page, check }) => {
        const ar = await page.$$eval('#picker-ar option', (os) => os.map((o) => o.textContent))
        const dir = await page.$eval('#picker-ar select', (s) => getComputedStyle(s).direction)
        check(dir === 'rtl', `arabic select direction is ${dir}`)
        check(ar.length === 16, `arabic option count ${ar.length}`)
        check(ar.includes('اختيار متعدد') && ar.includes('رابط'), 'arabic labels missing')
        check(!ar.some((l) => /^[a-z_]+$/.test(l ?? '')), 'raw type name shown')
      },
    },
  ],
}
