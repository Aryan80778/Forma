import { test, expect } from '@playwright/test'
import { audit, close, phone, serveBuild } from './app'
import { catalog } from '../src/catalog'

serveBuild()
test.use({ viewport: phone, isMobile: true, hasTouch: true })
test.setTimeout(160000)

test('Earlier bookmarked links open the enhanced gallery, independently of Studio', async ({
  page,
}) => {
  const requests: string[] = []
  page.on('request', (req) => requests.push(req.url()))
  for (const url of ['/forma/', '/forma-enhanced/']) {
    await page.goto(url)
    await expect(page.locator('html')).toHaveClass(/enhanced/)
    await expect(page.locator('.products .card')).toHaveCount(catalog.length)
    await expect(page.locator('a[href*="studio"]')).toHaveCount(0)
    await expect(page.locator('.wordmark').first()).toHaveText('forma')
    await page.evaluate(() =>
      Promise.all(
        [...document.images].map((i) => {
          i.loading = 'eager'
          return i.decode()
        }),
      ),
    )
    await expect(page.locator('.plain-mark')).toHaveCount(0)
    const gallery = await page
      .locator('.products .card')
      .evaluateAll((rows) =>
        rows.map((row) => [
          getComputedStyle(row).backgroundColor,
          row.querySelector('img')?.getAttribute('src'),
        ]),
      )
    expect(gallery).toEqual(
      catalog.map((o) => ['rgb(255, 255, 255)', '/porcelain/' + o.artwork + '.webp']),
    )
  }
  expect(
    requests.some(
      (url) =>
        url.includes('/bases/') ||
        url.includes('/assets/Studio-') ||
        url.includes('/forma-v2-art/'),
    ),
  ).toBeFalsy()
  await page.goto('/forma-classic/')
  await expect(page.locator('.card')).toHaveCount(catalog.length)
  await page.goto('/forma-v2/')
  await expect(page.locator('.tile-v2')).toHaveCount(catalog.length)
})

test('The first add is unique, and a bag follow-up shows the chosen item and quantity', async ({
  page,
}) => {
  await page.goto('/forma-enhanced/')
  const first = page.locator('.card').first()
  const trigger = first.locator('.quick-add')
  await trigger.tap()
  await expect(trigger).toHaveAccessibleName(/1 in bag/)
  await expect(page.locator('.bag-button')).toHaveAccessibleName('Bag 1 item')
  await trigger.tap()
  const bag = page.locator('.bag-sheet')
  await expect(bag.locator('.bag-total')).toContainText('19.90 USDT')
  await bag.getByLabel('Increase ChatGPT Plus').tap()
  await close(page)
  await expect(trigger).toHaveAccessibleName(/2 in bag/)
  await page.reload()
  await first.locator('.product-open').tap()
  await expect(page.locator('dialog')).toContainText('Activation link')
  await page.locator('summary').tap()
  await expect(page.locator('details p')).toContainText('private link')
  await page.getByRole('button', { name: 'View bag', exact: true }).tap()
  await expect(bag.locator('.bag-total')).toContainText('39.80 USDT')
  await bag.getByLabel('Decrease ChatGPT Plus').tap()
  await bag.getByLabel('Remove ChatGPT Plus').tap()
  await expect(bag.locator('.empty')).toContainText('Your bag is empty')
  await page.goBack()
  await expect(bag).toHaveCount(0)
  await expect(trigger).toHaveAccessibleName(/Add ChatGPT Plus to bag/)
})

test('Delivery, price, stock and order combine and can be cleared separately', async ({ page }) => {
  await page.goto('/forma/')
  const dialog = page.getByRole('dialog')
  const cards = page.locator('.card')
  await page.locator('.order-button').tap()
  await dialog.getByRole('button', { name: 'Price high to low' }).tap()
  await expect(cards.first()).toContainText('Perplexity Pro')
  await page.locator('.filter-button').tap()
  await dialog.getByLabel('Under 20').check()
  await dialog.getByLabel('Team invite').check()
  await dialog.getByLabel('In stock').check()
  await expect(dialog.locator('.primary')).toHaveText('Show 1 offer')
  await dialog.locator('.primary').tap()
  await expect(cards).toHaveCount(1)
  await expect(cards).toContainText('Figma Pro')
  await page.getByLabel('Remove filter Under 20 USDT').tap()
  await expect(cards).toHaveCount(2)
  await expect(cards.first()).toContainText('Notion Plus')
  await page.locator('.filter-button').tap()
  await dialog.getByLabel('Instant delivery').check()
  await expect(dialog.locator('.primary')).toHaveText('Show 0 offers')
  await dialog.locator('.primary').tap()
  await expect(page.locator('.empty')).toContainText('No matching offers')
  await page.getByRole('button', { name: 'Clear search & filters' }).tap()
  await expect(cards).toHaveCount(16)
  await page.getByRole('textbox').fill('chat GPT')
  await expect(cards).toHaveCount(3)
  await page.getByRole('textbox').fill('anthropic')
  await expect(cards).toHaveCount(2)
})

test('Saved offers have a return path to the exact place in the catalog', async ({ page }) => {
  await page.goto('/forma-enhanced/')
  await page.getByRole('button', { name: 'AI tools', exact: true }).tap()
  await page.locator('.order-button').tap()
  await page.getByRole('dialog').getByText('Name A–Z').tap()
  await page.getByRole('button', { name: 'Save Gemini Pro', exact: true }).tap()
  const y = await page.evaluate(() => {
    window.scrollTo(0, 180)
    return scrollY
  })
  expect(y).toBeGreaterThan(50)
  await page.getByLabel('Saved offers').tap()
  await expect(page.locator('.card')).toHaveCount(1)
  await page.locator('.card .product-open').tap()
  await page.goBack()
  await expect(page.locator('dialog')).toHaveCount(0)
  await expect(page.locator('.card')).toHaveCount(1)
  await page.goBack()
  await expect(page.locator('.card')).toHaveCount(7)
  await expect(page.locator('.order-button')).toContainText('A to Z')
  await expect.poll(() => page.evaluate(() => window.scrollY)).toBe(y)
  await page.getByLabel('Saved offers').tap()
  await page.getByLabel('Remove Gemini Pro from saved').tap()
  await expect(page.locator('.empty')).toContainText('No saved offers yet')
  await page.getByLabel('Back to store').tap()
  await expect(page.locator('.card')).toHaveCount(7)
})

test('New help, sorting and demo feedback are keyboard-accessible', async ({ page }) => {
  await page.goto('/forma-enhanced/')
  await page.locator('.order-button').tap()
  await audit(page)
  await page.keyboard.press('Escape')
  await expect(page.locator('.order-button')).toBeFocused()
  await page.locator('footer').getByText('How it works').click()
  await expect(page.getByRole('dialog')).toContainText('Redeem code')
  await audit(page)
  await close(page)
  await page.locator('footer').getByText('Back to top').tap()
  await expect.poll(() => page.evaluate(() => scrollY)).toBe(0)
  await page.locator('.quick-add').first().tap()
  await expect(page.locator('.bag-status')).toHaveCount(0)
  await page.getByRole('button', { name: 'Bag 1 item' }).tap()
  await page.getByRole('button', { name: 'Simulate purchase' }).tap()
  await audit(page)
})

test('Six complete offers fit on phone screens and have separate tap targets', async ({ page }) => {
  await page.goto('/forma-enhanced/')
  const cards = page.locator('.gallery .card')
  await expect(cards).toHaveCount(catalog.length)
  await page.evaluate(async () => {
    await document.fonts.ready
  })
  for (const [width, height] of [
    [360, 800],
    [390, 844],
    [430, 932],
  ]) {
    await page.setViewportSize({ width, height })
    const data = await cards.evaluateAll((rows) =>
      rows.slice(0, 6).map((el) => {
        const rect = (s: string) => el.querySelector(s)!.getBoundingClientRect()
        const add = rect('.quick-add'),
          save = rect('.save-button')
        return {
          visible: el.getBoundingClientRect().bottom <= window.innerHeight,
          inset: rect('.art').bottom < rect('.product-name').top,
          targets: [add, save].every((b) => b.width >= 48 && b.height >= 48),
          gap: add.left - rect('.money').right,
        }
      }),
    )
    for (const offer of data) {
      expect(offer.visible, width + 'px').toBeTruthy()
      expect(offer.inset).toBeTruthy()
      expect(offer.targets).toBeTruthy()
      expect(offer.gap).toBeGreaterThan(0)
    }
  }
  await page.setViewportSize(phone)
  // A second tap on a different offer must work even in the last visible row.
  await cards.nth(0).locator('.quick-add').tap()
  await cards.nth(5).locator('.quick-add').tap()
  await expect(page.locator('.bag-button')).toHaveAccessibleName('Bag 2 items')
  await expect(cards.nth(5).locator('.quick-add')).toHaveAccessibleName(/1 in bag/)
  await expect(page.getByRole('dialog')).toHaveCount(0)
  await page.locator('.bag-button').tap()
  await expect(page.locator('.bag-preview')).toHaveCount(0)
  await close(page)
  await page.evaluate(() => window.scrollTo(0, document.body.scrollHeight))
  await expect(page.locator('header.scrolled')).toBeVisible()
  await expect(page.locator('.bag-button')).toBeInViewport({ ratio: 1 })
  expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBe(phone.width)
})

test('Back and forward gestures return to the saved list and its product without losing the grid', async ({
  page,
}) => {
  await page.goto('/forma-enhanced/')
  const dialog = page.getByRole('dialog')
  await page.getByLabel('Save ChatGPT Plus', { exact: true }).tap()
  await page.evaluate(() => window.scrollTo(0, 360))
  const home = page.getByRole('button', { name: 'Saved offers', exact: true })
  await expect(home).toBeInViewport()
  const box = await home.boundingBox()
  await page.touchscreen.tap(box!.x + box!.width / 2, box!.y + box!.height / 2)
  await expect(page.locator('.gallery .card')).toHaveCount(1)
  await page.locator('.card .product-open').tap()
  await expect(dialog).toHaveAccessibleName('ChatGPT Plus')
  await page.goBack()
  await expect(dialog).toHaveCount(0)
  await page.goBack()
  await expect.poll(() => page.evaluate(() => scrollY)).toBe(360)
  await page.goForward()
  await expect(page.locator('.gallery .card')).toHaveCount(1)
  await page.goForward()
  await expect(dialog).toHaveAccessibleName('ChatGPT Plus')
  await close(page)
  await page.getByLabel('Back to store').tap()
  await expect.poll(() => page.evaluate(() => scrollY)).toBe(360)
})

test('A simulated order leaves unrelated old local IDs alone and returns to the top', async ({
  page,
}) => {
  await page.goto('/forma-enhanced/')
  await page.evaluate(() => {
    localStorage.setItem(
      'subscription-demo:bag',
      JSON.stringify({ 'local-only-v2': 1, 'chatgpt-go': 1, 'chatgpt-plus': 1 }),
    )
  })
  await page.reload()
  await page.evaluate(() => window.scrollTo(0, document.documentElement.scrollHeight))
  await page.getByLabel('Bag 2 items').tap()
  await expect(page.locator('.bag-total')).toContainText('27.80 USDT')
  await page.getByRole('button', { name: 'Simulate purchase' }).tap()
  await page.getByRole('button', { name: 'Back to the store' }).tap()
  await expect(page.getByRole('dialog')).toHaveCount(0)
  await expect.poll(() => page.evaluate(() => scrollY)).toBe(0)
  const data = await page.evaluate(() =>
    JSON.parse(localStorage.getItem('subscription-demo:bag') || '{}'),
  )
  expect(data).toEqual({ 'local-only-v2': 1 })
})
test('Full prices stay separate from controls with larger text', async ({ page }) => {
  await page.goto('/forma-enhanced/')
  await page.locator('.card').first().waitFor()
  await page.evaluate(() => document.fonts.ready)
  for (const size of [112.5, 125, 150]) {
    await page.evaluate((value) => (document.documentElement.style.fontSize = value + '%'), size)
    for (const width of [320, 360, 390, 430, 580, 860, 1000, 1440]) {
      await page.setViewportSize({ width, height: 880 })
      const issues = await page.evaluate(() => {
        const list = []
        if (document.documentElement.scrollWidth > window.innerWidth) list.push('page')
        for (const card of document.querySelectorAll('.card')) {
          const price = card.querySelector('.money')!.getBoundingClientRect()
          const add = card.querySelector('.quick-add,.sold')!.getBoundingClientRect()
          if (price.right > add.left && price.bottom > add.top)
            list.push(card.querySelector('.product-name')!.textContent)
        }
        return list
      })
      expect.soft(issues, width + 'px with ' + size + '% text').toEqual([])
    }
  }
})
