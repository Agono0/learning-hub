import { expect, test } from '@playwright/test'

for (const route of ['/dev/accessibility-controls', '/dev/accessibility-overlays']) {
  test(`production does not expose ${route}`, async ({ request }) => {
    const response = await request.get(route)
    expect(response.status()).toBe(404)
  })
}
