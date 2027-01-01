import { expect, test, type Page } from '@playwright/test'
import { audit, phone, serveBuild } from './app'
import { quantityLimit } from '../src/home/offers'
import { subscriptions } from '../src/home/selection'

serveBuild()
test.use({ viewport: phone, isMobile: true, hasTouch: true, actionTimeout: 25000 })
test.setTimeout(200000)

const product = (page: Page, id: string) => page.locator('[data-offer="' + id + '"]')
const dialog = (page: Page) => page.getByRole('dialog')
async function ready(page: Page, path = '/home/') {
  await page.goto(path)
  await page.evaluate(() => document.fonts.ready)
}
async function closed(page: Page) {
  await expect(dialog(page)).toHaveCount(0)
  await expect(page.locator('html')).not.toHaveClass(/has-product/)
  await expect(page).toHaveURL(/\/(home\/)?$/)
}

test('All sixteen in-stock products retain their own identity, timing and full price', async ({ page }) => {
  const errors: string[] = []
  page.on('pageerror', error => errors.push(error.message))
  page.on('response', response => {
    if (response.status() >= 400) errors.push(response.url())
  })
  await ready(page)
  for (const item of subscriptions.filter(item => quantityLimit(item) > 0)) {
    const trigger = product(page, item.id).locator('.product-open')
    await trigger.tap()
    await expect(dialog(page)).toHaveAccessibleName(item.name)
    await expect(dialog(page)).toHaveAccessibleDescription(item.description)
    await expect(page.locator('.sheet-close')).toBeFocused()
    await expect(page.locator('.product-category')).toHaveText(item.category)
    const category = page.locator('[data-topic="' + item.category + '"] img')
    await expect(page.locator('.product-category img')).toHaveAttribute(
      'src', (await category.getAttribute('src'))!,
    )
    await expect(page.locator('.product-facts dd')).toHaveText([item.validity, item.delivery, item.timing])
    await expect(page.locator('.sheet-total .price')).toHaveText((item.price / 100).toFixed(2) + ' USDT')
    await expect(page.locator('.sheet-add')).toBeEnabled()
    await expect(page.locator('.keycap img:first-child')).toHaveAttribute('src', item.cover || '/home/enamel/' + item.artwork + '.webp', { timeout: 15000 })
    await page.locator('dialog img').evaluateAll(images => Promise.all(images.map(i => (i as HTMLImageElement).decode())))
    await expect(page.locator('.stage .inlay')).toHaveAttribute('src', '/home/enamel/' + item.artwork + '.svg')
    await expect(page.locator('dialog :enabled')).toHaveCount(3)
    await page.locator('.sheet-close').tap()
    await closed(page)
    await expect(trigger).toBeFocused()
  }
  expect(errors).toEqual([])
})

test('Card cover, label and price open the sheet, save and add stay on the grid', async ({ page }) => {
  await ready(page, '/')
  const card = product(page, 'chatgpt-plus')
  for (const target of ['.favorite', '.add', '.picture', '.validity', 'h2', '.price']) {
    const rect = await card.locator(target).boundingBox()
    await page.touchscreen.tap(rect!.x + rect!.width / 2, rect!.y + rect!.height / 2)
    if (target === '.favorite' || target === '.add') {
      await closed(page)
    } else {
      await expect(dialog(page)).toHaveAccessibleName('ChatGPT Plus')
      await page.touchscreen.tap(22, 28)
      await closed(page)
    }
  }
  await expect(page.locator('.topics button:enabled')).toHaveCount(6)
})

test('History, keyboard, scrolling and focus stay local to the selected product', async ({ page }) => {
  await ready(page)
  const trigger = product(page, 'dropbox-plus').locator('.product-open')
  await trigger.evaluate(button => button.scrollIntoView({ block: 'center' }))
  await trigger.focus()
  const start = await page.evaluate(() => scrollY)
  expect(start).toBeGreaterThan(200)
  await page.keyboard.press('Enter')
  await expect(dialog(page)).toHaveAccessibleName('Dropbox Plus')
  await expect(page).toHaveURL(/#product\/dropbox-plus$/)
  await page.goBack()
  await closed(page)
  await expect(trigger).toBeFocused()
  await expect(trigger).toHaveCSS('outline-style', 'none')
  expect(await trigger.evaluate(node => getComputedStyle(node, '::after').outlineStyle)).toBe('solid')
  expect(await page.evaluate(() => scrollY)).toBe(start)
  await page.goForward()
  await expect(dialog(page)).toHaveAccessibleName('Dropbox Plus')
  await page.keyboard.press('Escape')
  await closed(page)
  await expect(trigger).toBeFocused()
  expect(await page.evaluate(() => scrollY)).toBe(start)
  await trigger.press('Space')
  await expect(dialog(page)).toBeVisible()
  await page.locator('.sheet-close').press('Enter')
  await closed(page)
  expect(await page.evaluate(() => scrollY)).toBe(start)
})

test('Direct links and reloads preserve the product, an unknown ID stays in the catalog', async ({ page }) => {
  await ready(page, '/#product/chatgpt-plus')
  await page.goBack()
  await closed(page)
  await expect(page.locator('.product-open:focus-visible')).toHaveCount(0)
  await ready(page, '/home/#product/figma-pro')
  await expect(dialog(page)).toHaveAccessibleName('Figma Pro')
  await page.reload()
  await expect(dialog(page)).toHaveAccessibleName('Figma Pro')
  await page.locator('.sheet-close').tap()
  await closed(page)
  await ready(page, '/home/#product/unlisted-item')
  await expect(dialog(page)).toHaveCount(0)
  await expect(page.getByRole('heading', { name: 'Subscriptions', exact: true })).toBeVisible()
})

test('A short drag springs back, a downward swipe dismisses and motion may be reduced', async ({ page }) => {
  await page.emulateMedia({ reducedMotion: 'no-preference' })
  await ready(page)
  await product(page, 'claude-pro').locator('.product-open').tap()
  const stage = page.locator('.stage')
  await expect(stage).toBeVisible()
  await page.evaluate(() => Promise.allSettled(document.getAnimations().map(a => a.finished)))
  const before = (await stage.boundingBox())!
  const cx = before.x + before.width / 2
  const cy = before.y + 28
  const touch = await page.context().newCDPSession(page)
  async function pull(offset: number) {
    const point = (y: number) => ({ x: cx, y, id: 1 })
    await touch.send('Input.dispatchTouchEvent', { type: 'touchStart', touchPoints: [point(cy)] })
    for (let n = 1; n <= 6; n++) {
      await touch.send('Input.dispatchTouchEvent', { type: 'touchMove', touchPoints: [point(cy + n * offset / 6)] })
    }
    await touch.send('Input.dispatchTouchEvent', { type: 'touchEnd', touchPoints: [] })
  }
  await pull(22)
  await expect(dialog(page)).toBeVisible()
  await expect.poll(async () => Math.round((await stage.boundingBox())!.y)).toBe(Math.round(before.y))
  await expect(dialog(page)).not.toHaveClass(/dragging|returning|entering/)
  expect(await dialog(page).evaluate(el => getComputedStyle(el).animationName)).toBe('none')
  await pull(175)
  await closed(page)
  await page.emulateMedia({ reducedMotion: 'reduce' })
  await product(page, 'chatgpt-plus').locator('.product-open').tap()
  await expect(dialog(page)).toBeVisible()
  expect(await page.evaluate(() => document.getAnimations().length)).toBe(0)
  await audit(page)
})

test('Short phones, larger fonts, tablets and desktops keep the price and facts reachable', async ({ page }) => {
  await ready(page, '/home/#product/perplexity-pro')
  await expect(dialog(page)).toBeVisible()
  for (const [width, height] of [
    [320, 568], [351, 482], [360, 640], [360, 720], [390, 664], [390, 844], [412, 915], [430, 932],
    [568, 320], [640, 360], [844, 390], [768, 1024], [1024, 768], [1280, 800], [1440, 960],
  ]) {
    await page.setViewportSize({ width, height })
    const issues = await page.evaluate(() => {
      const errors: string[] = []
      const root = document.documentElement
      const find = (s: string) => document.querySelector<HTMLElement>(s)!
      const box = (s: string) => find(s).getBoundingClientRect()
      for (const size of [100, 125, 150, 200]) {
        root.style.fontSize = size + '%'
        const note = (msg: string) => errors.push(size + '% ' + msg)
        if (root.scrollWidth > innerWidth) note('page overflow')
        const rect = box('dialog')
        if (rect.right > innerWidth + 1 || rect.top < -1 || rect.bottom > innerHeight + 1) note('sheet escaped viewport')
        for (const sel of ['dialog', '.sheet', '.sheet-body', '.sheet-total', '.sheet-total .price', '.sheet-add', '.sheet-buy', '.product-facts']) {
          const el = find(sel)
          if (el.scrollWidth > el.clientWidth + 1) note(sel + ' overflows')
        }
        if (box('.sheet-close').width < 48 || box('.sheet-close').height < 48) note('small close target')
        if (box('.sheet-body').height < 100) note('description cannot be read')
        if (box('.sheet-total strong').bottom < box('.sheet-total .price span').top) note('wrapped currency')
        if (Math.abs(box('.sheet-total').right - rect.right) > 1) note('empty space beside total')
        if (Math.abs(box('.sheet-body').right - rect.right) > 1) note('empty space beside facts')
        const price = box('.sheet-total .price')
        const add = box('.sheet-add')
        if (price.right > add.left && price.bottom > add.top) note('price overlaps bag')
        if (size === 100) {
          if (innerHeight >= 600 && find('.sheet-body').scrollHeight > find('.sheet-body').clientHeight + 1) note('normal details clipped')
          // The total and both buttons stay on screen at every size, and the
          // text scrolls behind them rather than hiding under them.
          if (box('.sheet-total').bottom > innerHeight + 1) note('invisible total')
          if (add.bottom > innerHeight + 1) note('add to bag out of view')
          const buy = find('.sheet-buy')
          if (buy.offsetWidth && box('.sheet-buy').bottom > innerHeight + 1) note('buy now out of view')
        }
      }
      root.style.removeProperty('font-size')
      return errors
    })
    expect.soft(issues, width + '×' + height).toEqual([])
  }
  await audit(page)
})

test('Claude Max artwork travels from its card into the sheet and back again', async ({ page }) => {
  await page.emulateMedia({ reducedMotion: 'no-preference' })
  await ready(page)
  const card = product(page, 'claude-max')
  await card.scrollIntoViewIfNeeded()
  await card.locator('.picture img:first-child').evaluate(el => (el as HTMLImageElement).decode())
  const source = await card.locator('.picture img:first-child').getAttribute('src')
  const observed = await page.evaluate(async () => {
    const sheet = document.querySelector<HTMLDialogElement>('dialog')!
    const stage = sheet.querySelector<HTMLElement>('.stage')!
    const origin = document.querySelector<HTMLElement>('[data-offer="claude-max"]')!
    const from = origin.querySelector('.picture')!.getBoundingClientRect()
    const sources: string[] = []
    const changes = new MutationObserver(() => {
      sources.push(...Array.from(stage.querySelectorAll('img'), img => img.getAttribute('src')!))
    })
    changes.observe(stage, { childList: true, subtree: true, attributes: true, attributeFilter: ['src'] })
    origin.querySelector<HTMLButtonElement>('.product-open')!.click()
    const ghost = document.querySelector<HTMLElement>('.art-flight')
    const start = ghost ? ghost.getBoundingClientRect() : null
    // The sheet's own artwork never animates: the same picture travels outside it.
    const artMoves = stage.getAnimations({ subtree: true }).length
    await Promise.allSettled(document.getAnimations().map(a => a.finished))
    await new Promise(done => setTimeout(done, 60))
    const settled = !!document.querySelector('.art-flight')
    const keycap = getComputedStyle(stage.querySelector<HTMLElement>('.keycap')!).visibility
    const closed = new Promise<void>(done => sheet.addEventListener('close', () => done(), { once: true }))
    sheet.querySelector<HTMLButtonElement>('.sheet-close')!.click()
    const back = !!document.querySelector('.art-flight')
    await closed
    changes.disconnect()
    return { sources, artMoves, start, from, settled, keycap, back }
  })
  expect(observed.sources).toEqual([source, '/home/enamel/max.svg'])
  expect(observed.artMoves).toBe(0)
  expect(observed.start).not.toBeNull()
  expect(Math.round(observed.start!.left)).toBe(Math.round(observed.from.left))
  expect(Math.round(observed.start!.top)).toBe(Math.round(observed.from.top))
  expect(observed.settled).toBe(false)
  expect(observed.keycap).toBe('visible')
  expect(observed.back).toBe(true)
})
