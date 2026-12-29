import { test, expect } from '@playwright/test'
import { catalog } from '../src/catalog'

import { audit, close, open, phone, serveBuild } from './app'
serveBuild()

for (const style of ['forma', 'sola']) {
  test(style + ' layout checks', async ({ page }) => {
    await open(page, style)
    for (const width of [
      320, 346, 360, 375, 390, 412, 430, 540, 580, 650, 768, 859, 860, 920, 1000, 1024, 1280, 1440,
    ]) {
      await page.setViewportSize({ width, height: width < 500 ? 820 : 900 })
      await page.waitForTimeout(90)
      const issues = await page.evaluate(() => {
        const errors = [] as string[]
        if (document.documentElement.scrollWidth > window.innerWidth) errors.push('overflow')
        const all = (s: string) => Array.from(document.querySelectorAll<HTMLElement>(s))
        for (const row of all('.products li')) {
          const get = (s: string) => row.querySelector(s)!.getBoundingClientRect()
          const price = get('.money'),
            name = get('.product-name')
          const action = get('.quick-add,.sold')
          if (price.right > action.left && price.bottom > action.top && price.top < action.bottom)
            errors.push('price overlaps ' + row.innerText)
          if (row.scrollWidth > row.clientWidth + 1) errors.push('item overflow ' + row.innerText)
          if (name.height > 32 && name.right > price.left && name.bottom > price.top)
            errors.push('name overlaps ' + row.innerText)
        }
        const nav = all('.categories')[0]
        if (
          !document.documentElement.classList.contains('original') &&
          nav.scrollWidth > nav.clientWidth + 1
        )
          errors.push('tabs overrun ' + (nav.scrollWidth - nav.clientWidth))
        return errors
      })
      expect.soft(issues, width + 'px').toEqual([])
    }
    await page.evaluate(async () => {
      await Promise.all(
        [...document.images].map((i) => {
          i.loading = 'eager'
          return i.decode()
        }),
      )
    })
    await expect(page.locator('.product-open')).toHaveCount(catalog.length)
    await audit(page)
  })

  test.describe(style + ' touch', () => {
    test.use({ viewport: phone, isMobile: true, hasTouch: true })
    test('browse, filter, save, search, hardware back', async ({ page }) => {
      await open(page, style)
      const dialog = page.getByRole('dialog')
      const card = page.locator('.product-open')
      await page.getByRole('button', { name: 'Design', exact: true }).tap()
      await expect(card).toHaveCount(2)
      await page.getByRole('button', { name: 'All', exact: true }).tap()
      await page.locator('.filter-button:visible').first().tap()
      await page.getByLabel('Price low to high').check()
      await page.getByLabel('In stock').check()
      await dialog.locator('.primary').tap()
      await expect(card).toHaveCount(15)
      await expect(card.first()).toContainText('ChatGPT Go')
      await card.first().tap()
      await dialog.locator('.save-button').tap()
      await page.goBack()
      await expect(dialog).toHaveCount(0)
      await page.getByRole('button', { name: 'Saved offers' }).tap()
      await expect(card).toHaveCount(1)
      await expect(card.first()).toContainText('ChatGPT Go')
      await page.getByLabel('Back to store').tap()
      if (style === 'sola') await page.getByRole('button', { name: 'Search', exact: true }).tap()
      const input = page.getByRole('textbox')
      await input.fill('ChatGPT')
      await expect(card).toHaveCount(3)
      await input.fill('unlisted-xyz')
      await expect(page.locator('.empty')).toBeVisible()
      await page.getByRole('button', { name: 'Clear search & filters' }).tap()
      await expect(card).toHaveCount(16)
      await card.filter({ hasText: 'Replit Core' }).tap()
      await expect(dialog.locator('.primary')).toBeDisabled()
      await close(page)
    })
    test('add, edit, compare, simulate', async ({ page }) => {
      await open(page, style)
      const dialog = page.getByRole('dialog')
      const bag = page.locator('.bag-button')
      await page.locator('.product-open').first().tap()
      await expect(dialog).toContainText('Worldwide')
      await dialog.locator('.primary').tap()
      await page.locator('.quick-add').nth(1).tap()
      await (style === 'forma' ? bag : page.locator('.status-action')).tap()
      await expect(dialog.locator('.bag-total')).toContainText('38.40')
      await dialog.getByLabel('Increase ChatGPT Plus').tap()
      await expect(dialog.locator('.bag-total')).toContainText('58.30')
      await dialog.getByLabel('Remove Claude Pro').tap()
      await expect(dialog.locator('.bag-total')).toContainText('39.80')
      await close(page)
      if (style === 'forma') {
        // Keep the storefront footer customer-facing. Comparison views still share a bag.
        await open(page, 'prism/')
      } else await page.locator('footer a').first().click()
      await expect(page).toHaveURL(new RegExp(style === 'sola' ? 'forma/$' : 'prism/$'))
      await bag.tap()
      await expect(dialog.locator('.bag-total')).toContainText('39.80')
      await dialog.getByLabel('Decrease ChatGPT Plus').tap()
      await dialog.getByRole('button', { name: 'Simulate purchase' }).tap()
      await expect(dialog).toContainText('Demo complete')
      await dialog.getByText('Back to the store').tap()
      await expect(bag).toHaveAccessibleName(/0 items/)
    })
    test('contrast, forms and semantics', async ({ page }) => {
      await open(page, style)
      await audit(page)
      await page.locator('.product-open').first().tap()
      await audit(page)
      await page.locator('.details .primary').tap()
      await page.locator('.bag-button').tap()
      await audit(page)
      await close(page)
      await page.locator('.filter-button:visible').first().tap()
      await audit(page)
    })
  })
  test(
    style + ' keeps the store usable on scroll and shows each price in full',
    async ({ page }) => {
      await page.setViewportSize({ width: 360, height: 800 })
      await open(page, style)
      await page.evaluate(() => window.scrollTo(0, 610))
      await expect(page.locator('.bag-button')).toBeInViewport()
      if (style === 'sola') {
        await expect(page.locator('.categories')).toBeInViewport()
        await page.getByRole('button', { name: 'Code', exact: true }).click()
        await expect(page.locator('.product-open').first()).toContainText('Cursor Pro')
        await page.getByRole('button', { name: 'All', exact: true }).click()
      } else {
        await page.getByRole('button', { name: 'Search', exact: true }).click()
        await expect(page.getByRole('textbox')).toBeFocused()
        await page.keyboard.press('Escape')
      }
      for (const item of catalog) {
        const button = page.locator('.product-open').filter({ hasText: item.name })
        await expect(button.locator('.money')).toHaveText((item.price / 100).toFixed(2) + ' USDT')
        await expect(button.locator('.duration')).toContainText(item.validity)
      }
      await page.getByRole('button', { name: 'Add Perplexity Pro to bag', exact: true }).click()
      await page.locator('.bag-button').click()
      await expect(page.locator('.bag-total')).toContainText('149.00 USDT')
    },
  )
  test(style + ' keyboard controls', async ({ page }) => {
    await open(page, style)
    await page.keyboard.press('/')
    await expect(page.getByRole('textbox')).toBeFocused()
    await page.keyboard.type('Claude')
    await expect(page.locator('.product-open')).toHaveCount(2)
    await page.keyboard.press('Escape')
    await page.locator('.product-open').first().focus()
    await page.keyboard.press('Enter')
    await expect(page.locator('dialog .close')).toBeFocused()
    await page.keyboard.press('Escape')
    await expect(page.locator('.product-open').first()).toBeFocused()
  })
}
test('links keep the original gallery available and open a light theme on the old alternate path', async ({
  page,
}) => {
  await open(page, 'original')
  await expect(page.locator('html')).toHaveClass('original')
  await expect(page.locator('.card')).toHaveCount(catalog.length)
  await page.locator('footer a').last().click()
  await expect(page.locator('html')).toHaveClass('refined')
  await open(page, 'relay')
  await expect(page.locator('html')).toHaveClass('sola')
  await expect(page.locator('.pass')).toHaveCount(catalog.length)
})

test.describe('Prism', () => {
  test.use({ viewport: phone, isMobile: true, hasTouch: true })
  test('shelf, search, saved offers and categories', async ({ page }) => {
    await open(page, 'prism')
    const list = page.locator('.products .product-open')
    const ribbon = page.locator('.pick-strip')
    await expect(list).toHaveCount(catalog.length)
    await page.getByLabel('Next picks').tap()
    await expect.poll(() => ribbon.evaluate((el) => el.scrollLeft)).toBeGreaterThan(300)
    await page.getByLabel('Previous picks').tap()
    await expect.poll(() => ribbon.evaluate((el) => el.scrollLeft)).toBeLessThan(4)
    const cdp = await page.context().newCDPSession(page)
    for (let x = 320; x >= 65; x -= 15) {
      await cdp.send('Input.dispatchTouchEvent', {
        type: x === 320 ? 'touchStart' : 'touchMove',
        touchPoints: [{ x, y: 220 }],
      })
    }
    await cdp.send('Input.dispatchTouchEvent', { type: 'touchEnd', touchPoints: [] })
    await expect.poll(() => ribbon.evaluate((el) => el.scrollLeft)).toBeGreaterThan(125)
    const dialog = page.getByRole('dialog')
    await expect(dialog).toHaveCount(0)
    await page.getByRole('button', { name: 'Categories', exact: true }).tap()
    await dialog.getByRole('button', { name: /Design/ }).tap()
    await expect(list).toHaveCount(2)
    await list.first().tap()
    await dialog.locator('.save-button').tap()
    await page.goBack()
    await expect(dialog).toHaveCount(0)
    await page.getByLabel('Saved offers').tap()
    await expect(list).toHaveCount(1)
    await expect(list.first()).toContainText('Figma Pro')
    await page.getByRole('button', { name: 'Shop', exact: true }).tap()
    const input = page.getByRole('textbox')
    await input.tap()
    await input.fill('ChatGPT')
    await expect(list).toHaveCount(3)
    await page.getByLabel('Grid view').tap()
    await expect(page.locator('.crystal-grid li')).toHaveCount(3)
    await page.getByLabel('Clear search', { exact: true }).tap()
    await expect(page.locator('.crystal-grid li')).toHaveCount(16)
    await page.locator('.filter-button').tap()
    await page.getByLabel('Price low to high').check()
    await page.getByLabel('In stock').check()
    await page.locator('.filters .primary').tap()
    await expect(list).toHaveCount(15)
    await expect(list.first()).toContainText('ChatGPT Go')
    await page.getByLabel('List view').tap()
    await expect(list.first()).toContainText('ChatGPT Go')
  })
  test('quick quantities, shared bag and no duplicate charges', async ({ page }) => {
    await open(page, 'prism')
    const lead = page.locator('.compact-offer').first()
    await lead.locator('.quick-add').tap()
    await lead.getByLabel('Increase Gemini Pro').tap()
    await expect(page.locator('.bag-button')).toHaveAccessibleName('Bag 2 items')
    await lead.getByLabel('Decrease Gemini Pro').tap()
    await page.locator('.pick-strip .product-open').first().tap()
    await page.locator('.details .primary').tap()
    await page.locator('.bag-button').tap()
    await expect(page.locator('.bag-total')).toContainText('69.80 USDT')
    await close(page)
    await page.getByRole('link', { name: /Try Forma/ }).click()
    await page.locator('.bag-button').tap()
    await expect(page.locator('.bag-total')).toContainText('69.80 USDT')
    await page.getByRole('button', { name: 'Simulate purchase' }).tap()
    await expect(page.getByRole('dialog')).toContainText('Demo complete')
  })
  test('mobile and desktop sizing, art and full prices', async ({ page }) => {
    await open(page, 'prism')
    for (const view of ['List view', 'Grid view']) {
      await page.getByLabel(view).click()
      await page.evaluate(() =>
        Promise.all(
          [...document.images].map((i) => {
            i.loading = 'eager'
            return i.decode()
          }),
        ),
      )
      await expect(page.locator('.plain-mark')).toHaveCount(0)
      await expect(page.locator('.products li')).toHaveCount(catalog.length)
      for (const width of [
        320, 346, 360, 365, 370, 375, 390, 412, 430, 540, 560, 650, 768, 859, 860, 920, 1000, 1024,
        1280, 1440,
      ]) {
        await page.setViewportSize({ width, height: width < 500 ? 800 : 940 })
        await page.waitForTimeout(80)
        const issues = await page.evaluate(() => {
          const errors: string[] = []
          if (document.documentElement.scrollWidth > innerWidth) errors.push('page overflow')
          for (const item of document.querySelectorAll<HTMLElement>('.jewel,.compact-offer')) {
            const price = item.querySelector('.money')!.getBoundingClientRect()
            const action = item.querySelector('.quick-add,.sold')!.getBoundingClientRect()
            if (price.right > action.left && price.bottom > action.top && price.top < action.bottom)
              errors.push('price hits control ' + item.innerText)
            if (item.scrollWidth > item.clientWidth + 1) errors.push('overflow ' + item.innerText)
            if (!item.querySelector('.money')?.textContent?.includes('USDT'))
              errors.push('missing USDT')
          }
          return errors
        })
        expect.soft(issues, view + ' ' + width).toEqual([])
      }
    }
    for (const item of catalog) {
      const button = page.locator('.products .product-open').filter({ hasText: item.name })
      await expect(button.locator('.money')).toHaveText((item.price / 100).toFixed(2) + ' USDT')
    }
  })
  test('keyboard access, colors and modal focus', async ({ page }) => {
    await open(page, 'prism')
    await audit(page)
    await page.keyboard.press('/')
    await expect(page.getByRole('textbox')).toBeFocused()
    await page.keyboard.type('Claude')
    await expect(page.locator('.products .product-open')).toHaveCount(2)
    await page.keyboard.press('Escape')
    await page.locator('.pick-strip .product-open').first().focus()
    await page.keyboard.press('Enter')
    await expect(page.locator('dialog .close')).toBeFocused()
    await audit(page)
    await page.keyboard.press('Escape')
    await page.getByRole('button', { name: 'Categories', exact: true }).tap()
    await audit(page)
    await close(page)
    await page.getByLabel('Grid view').tap()
    await audit(page)
  })
})

test.describe('Forma Version 2', () => {
  test.use({ viewport: phone, isMobile: true, hasTouch: true })
  test('the compact storefront needs no editor code or glass plates', async ({ page }) => {
    const requests: string[] = []
    page.on('request', (r) => requests.push(r.url()))
    await open(page, 'forma-v2')
    await expect(page.locator('.tile-v2')).toHaveCount(16)
    const size = await page.locator('.tile-v2').first().boundingBox()
    expect(size!.height).toBeLessThan(211)
    expect(requests.some((url) => url.includes('/bases/') || url.includes('/assets/Studio-'))).toBe(
      false,
    )
    await expect(page.locator('.wordmark')).toContainText('V2')
    await expect(page.locator('.plain-mark')).toHaveCount(0)
    await page.locator('footer a[href="/forma-classic/"]').tap()
    await expect(page.locator('.gallery .card')).toHaveCount(16)
    await page.getByRole('link', { name: 'Forma V2' }).click()
    await expect(page.locator('.tile-v2')).toHaveCount(16)
  })
  test('local logo, independent offer, bag, portable backup and removal', async ({
    page,
  }, info) => {
    test.setTimeout(140000)
    await open(page, 'studio')
    const art = page.locator('.preview-card .v2-art img')
    const ready = async () =>
      expect(page.getByRole('button', { name: 'Save image' })).toBeEnabled({ timeout: 15000 })
    const loadButton = page.locator('.upload-actions input')
    await ready()
    await expect(page.locator('.finishes button')).toHaveCount(16)
    const initial = await art.getAttribute('src')
    await loadButton.setInputFiles('tests/fixtures/Vela.svg')
    await expect(page.locator('.choose-logo')).toContainText('Change logo')
    await ready()
    expect(await art.getAttribute('src')).not.toEqual(initial)
    await page.getByRole('button', { name: 'Blue folds' }).tap()
    await ready()
    await page.getByLabel('Logo size', { exact: true }).fill('95')
    await ready()
    const [download] = await Promise.all([
      page.waitForEvent('download'),
      page.getByRole('button', { name: 'Save image' }).tap(),
    ])
    expect(download.suggestedFilename()).toMatch(/vela-art.webp/)
    await page.getByLabel('Product name').fill('Vela Plus')
    await page.getByLabel('Price in USDT').fill('29,90')
    await page.getByLabel('Validity').fill('45 days')
    await page.getByRole('button', { name: 'More details' }).tap()
    await page.getByRole('button', { name: 'Design', exact: true }).tap()
    await page.getByRole('button', { name: 'Redeem code' }).tap()
    await page.getByRole('button', { name: 'Within 1 hour' }).tap()
    await page.getByRole('button', { name: 'Add to my preview' }).tap()
    const lead = page.locator('.products .tile-v2').first()
    await expect(lead).toContainText('Vela Plus', { timeout: 20000 })
    await expect(lead).toContainText('45 days')
    await expect(lead.locator('.money')).toHaveText('29.90 USDT')
    await lead.locator('.product-open').tap()
    const dialog = page.getByRole('dialog')
    await expect(dialog).toContainText('Redeem code')
    await expect(dialog).toContainText('Within 1 hour')
    await dialog.locator('.primary').tap()
    await page.locator('.bag-button').tap()
    await expect(page.locator('.bag-total')).toContainText('29.90 USDT')
    await close(page)
    await page.reload()
    await expect(lead).toContainText('Vela Plus', { timeout: 15000 })
    await lead.locator('.product-open').tap()
    await dialog.getByText('Edit card').tap()
    await expect(page.getByLabel('Product name')).toHaveValue('Vela Plus', { timeout: 15000 })
    await ready()
    await page.getByRole('button', { name: /My cards/ }).tap()
    const [backed] = await Promise.all([
      page.waitForEvent('download'),
      dialog.getByRole('button', { name: 'Export' }).tap(),
    ])
    const filename = info.outputPath('copy.json')
    await backed.saveAs(filename)
    await dialog.getByRole('button', { name: 'Remove' }).tap()
    await dialog.getByRole('button', { name: 'Confirm removal' }).tap()
    await expect(page.getByLabel('Product name')).toHaveValue('', { timeout: 12000 })
    await ready()
    await page.getByRole('button', { name: /My cards/ }).tap()
    await dialog.locator('input[type=file]').setInputFiles(filename)
    await expect(page.getByLabel('Product name')).toHaveValue('Vela Plus', { timeout: 15000 })
    await expect(page.getByLabel('Logo size', { exact: true })).toHaveValue('95')
    await ready()
    await page.getByRole('link', { name: 'Store', exact: true }).tap()
    await expect(page.locator('.products .tile-v2')).toHaveCount(16, { timeout: 15000 })
    await expect(page.locator('.bag-button')).toHaveAccessibleName('Bag 0 items')
  })
  test('editor controls, color, empty art error and focus', async ({ page }) => {
    await open(page, 'studio')
    await expect(page.locator('.download-art')).toBeEnabled({ timeout: 16000 })
    await audit(page)
    await page.locator('.upload-actions input').setInputFiles({
      name: 'blank.svg',
      mimeType: 'image/svg+xml',
      buffer: Buffer.from('<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 512 512"/>'),
    })
    await expect(page.getByRole('alert')).toContainText('empty')
    await expect(page.locator('.make-submit .primary')).toBeDisabled()
    await page.locator('.upload-actions input').setInputFiles('tests/fixtures/Vela.svg')
    await expect(page.locator('.download-art')).toBeEnabled({ timeout: 16000 })
    await page.getByRole('button', { name: /My cards/ }).tap()
    await expect(page.locator('dialog .close')).toBeFocused()
    await page.keyboard.press('Escape')
    await expect(page.getByRole('button', { name: /My cards/ })).toBeFocused()
  })
})
