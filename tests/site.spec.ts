import { expect, test } from '@playwright/test'
import { audit, bagControl, openSearch, phone, savedControl, serveBuild } from './app'

serveBuild()
test.use({ viewport: phone, isMobile: true, hasTouch: true })

const pages = ['/', '/help/', '/404.html']

test('Every page fits each width and text size, and passes the accessibility audit', async ({ page }) => {
  test.setTimeout(160000)
  for (const path of pages) {
    await page.goto(path)
    await page.evaluate(() => document.fonts.ready)
    for (const [width, height] of [[320, 640], [351, 482], [390, 844], [600, 860], [768, 1024], [844, 390], [1024, 768], [1440, 900]]) {
      await page.setViewportSize({ width, height })
      const problems = await page.evaluate(width => {
        const issues: string[] = []
        const root = document.documentElement
        for (const size of [100, 150, 200]) {
          root.style.fontSize = size + '%'
          if (root.scrollWidth > width) issues.push(size + '% overflow')
        }
        root.style.removeProperty('font-size')
        for (const tab of document.querySelectorAll<HTMLElement>('.tabs a')) {
          if (tab.offsetWidth && (tab.offsetWidth < 48 || tab.offsetHeight < 48)) issues.push('small tab')
        }
        return issues
      }, width)
      expect.soft(problems, path + ' ' + width + 'x' + height).toEqual([])
    }
    await page.setViewportSize(phone)
    await audit(page)
  }
})

test('The hero belongs to All and leaves room for filtered results', async ({ page }) => {
  await page.goto('/')
  const hero = page.locator('.hero')
  await page.locator('[data-topic=Design]').tap()
  await expect(hero).toBeHidden()
  await page.locator('.masthead .brand').tap()
  await expect(hero).toBeVisible()
  await (await openSearch(page)).fill('notion')
  await expect(hero).toBeHidden()
  await page.locator('.clear').tap()
  await expect(hero).toBeVisible()
  await bagControl(page).tap()
  await expect(hero).toBeHidden()
  await expect(page.locator('.tabs')).toBeHidden()
})

test('Sorting All brings the reordered list into view', async ({ page }) => {
  await page.goto('/')
  await page.locator('.sort').tap()
  await page.getByRole('button', { name: 'Price low to high' }).tap()
  const first = page.locator('.offer:visible').first()
  await expect(first.locator('.price strong')).toHaveText('7.90')
  await expect(first).toBeInViewport({ ratio: 1 })
})

test('My orders opens from the tab bar and returns to the same list', async ({ page }) => {
  await page.goto('/')
  await page.locator('.tabs').getByText('Orders').tap()
  await expect(page.locator('.orders-page')).toBeVisible()
  await page.locator('.orders-page .shopping-link').tap()
  await expect(page.locator('.orders-page')).toBeHidden()
  await expect(page.locator('h1:visible')).toHaveText('Subscriptions')
  await page.goto('/help/')
  await page.locator('.tabs').getByText('Orders').tap()
  await expect(page.locator('.orders-page')).toBeVisible()
  await expect(page).toHaveURL('/')
  await page.goBack()
  await expect(page.locator('.orders-page')).toBeHidden()
})

test('Links from other pages open the matching storefront view', async ({ page }) => {
  await page.goto('/')
  await page.locator('[data-offer=chatgpt-plus] .add').tap()
  await page.goto('/help/')
  await expect(bagControl(page).locator('b')).toHaveText('1')
  await bagControl(page).tap()
  await expect(page.locator('#bag-screen')).toBeVisible()
  await page.goto('/help/')
  await page.locator('footer').getByText('Design', { exact: true }).tap()
  await expect(page.locator('h1:visible')).toHaveText('Design')
  await page.goto('/help/')
  await savedControl(page).tap()
  await expect(page.locator('h1:visible')).toHaveText('Saved')
  await page.goto('/?q=notion')
  await expect(page.locator('.offer:visible')).toHaveCount(1)
  await expect(page).toHaveURL('/')
})
