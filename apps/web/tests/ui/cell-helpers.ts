import { expect, type Locator, type Page } from '@playwright/test'

/**
 * DBS-220 rule 4 and DBS-325 rule 2: a cell is not an editor until the user opens it. A spec that
 * types into a grid cell opens it first through this helper, which is the click a user makes, and
 * the assertions that follow then read the real editor and nothing else.
 *
 * The resting cell and its editor carry the same label - `database.cell.label`, "<property> for
 * <row>" - so one label finds the cell before it is opened and the input once it is.
 */
export async function activateCell(scope: Page | Locator, label: string): Promise<void> {
  await scope.getByRole('button', { name: label, exact: true }).first().click()
  await expect(scope.getByRole('textbox', { name: label, exact: true }).first()).toBeVisible()
}

/**
 * The value a cell shows without opening it, as the user reads it. Reading through the editor
 * instead would prove only that the editor agrees with itself.
 */
export async function cellText(scope: Page | Locator, label: string): Promise<string> {
  return (await scope.getByRole('button', { name: label, exact: true }).first().innerText()).trim()
}
