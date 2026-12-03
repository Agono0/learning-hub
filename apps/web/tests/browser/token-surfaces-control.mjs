export default {
  entry: 'apps/web/tests/browser/entries/token-surfaces-control.tsx',
  viewport: { width: 300, height: 120 },
  steps: [
    {
      name: 'importing the component does not kill the entry',
      run: async ({ page, check }) => {
        check((await page.$('#marker')) !== null, 'nothing rendered: the import is fatal')
      },
    },
  ],
}
