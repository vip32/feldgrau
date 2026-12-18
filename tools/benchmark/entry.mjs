/** @file Enters a fresh yard from a benchmark's existing title, browser and URL. */

/**
 * Deploy through the map at the selected difficulty. Skip only a visible
 * arrival film and wait until setup has control of the canvas.
 * @param {import('@playwright/test').Page} page
 * @returns {Promise<void>}
 */
export async function deployFresh(page) {
  await page.locator('#opening [data-entry="bunker"]').click()
  await page.locator('#bunker [data-object="table"]').click()
  await page.locator('#deployment [data-deploy]').click()
  const skip = page.locator('#opening[data-stage="film"] [data-entry="skip"]')
  const yard = page.locator('#yard:focus')
  await skip.or(yard).waitFor()
  if (await skip.isVisible()) await skip.click()
  await yard.waitFor()
  await page.locator('#overlay[data-mode="ready"]:not([data-lobby])').waitFor()
}
