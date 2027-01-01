import { test, expect, type Page } from '@playwright/test'
import AxeBuilder from '@axe-core/playwright'
// For a repeatable offline run use the built HTML, fonts, JS, CSS and art directly.
// Set TEST_URL to test a deployed static site with the same interactions.
import { resolve, sep } from 'node:path'
export const serveBuild = () =>
  test.beforeEach(async ({ context }) => {
    if (process.env.TEST_URL) return
    const dist = resolve('dist')
    await context.route('**/*', (route) => {
      const url = new URL(route.request().url())
      const path = url.pathname.replace(/^\/+/, '')
      const filename = path.includes('.') ? path : path + '/index.html'
      const target = resolve(dist, filename.replace(/^\/+/, ''))
      if (url.origin !== 'https://store.example' || !target.startsWith(dist + sep))
        return route.abort()
      return route.fulfill({ path: target })
    })
  })
export const phone = { width: 390, height: 844 }
// The header carries Saved and Bag on wide screens. On a phone the header carries
// search and Saved, and the tab bar carries the rest.
export const bagControl = (page: Page) => page.locator('.bag:visible, .tab-bag:visible').first()
export const savedControl = (page: Page) => page.locator('.saved:visible').first()
// The field is always open on wide screens. On a phone the header button opens it
// over the header row.
export const openSearch = async (page: Page) => {
  const field = page.getByRole('searchbox')
  if (!(await field.isVisible())) await page.locator('.tools .find').tap()
  return field
}
export const audit = async (page: Page) => {
  const { violations } = await new AxeBuilder({ page })
    .withTags(['wcag2a', 'wcag2aa', 'wcag21a', 'wcag21aa'])
    .analyze()
  expect
    .soft(
      violations.map((v) => [v.id, v.nodes.slice(0, 2).map((n) => [n.target, n.failureSummary])]),
    )
    .toEqual([])
}

// Exercise the same requirement check that a shopper encounters on the grid.
export async function addAllOffers(page: Page) {
  await page.locator('.offer:not(:has([data-requirement])) .add').evaluateAll(buttons => buttons.forEach(b => (b as HTMLButtonElement).click()))
  for (const add of await page.locator('.offer:has([data-requirement]) .add').all()) {
    await add.tap()
    await expect(page.locator('.requirement')).toBeVisible()
    await page.locator('.sheet-add').tap()
    await page.locator('.sheet-close').tap()
    await expect(page.locator('#product-sheet')).toBeHidden()
  }
}
