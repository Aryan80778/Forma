import { expect, test } from '@playwright/test'
import { addAllOffers, audit, bagControl, openSearch, phone, savedControl, serveBuild } from './app'
import { catalog, categories } from '../src/catalog'
import { subscriptions, topicsFor } from '../src/home/selection'

serveBuild()
test.use({ viewport: phone, isMobile: true, hasTouch: true })
test.setTimeout(160000)

test('Both home links open the same catalog with working categories', async ({ page }) => {
  const scripts: string[] = []
  page.on('request', (request) => {
    if (request.resourceType() === 'script') scripts.push(request.url())
  })
  for (const url of ['/home/', '/']) {
    const result = await page.goto(url)
    expect(result?.ok()).toBe(true)
    await expect(page.getByRole('main')).toBeVisible()
    await expect(page.locator('nav button')).toHaveText([...categories])
    const icons = await page.locator('nav button img').evaluateAll(async images => {
      return Promise.all(images.map(async el => {
        const image = el as HTMLImageElement
        await image.decode()
        return image.currentSrc
      }))
    })
    expect(new Set(icons).size).toBe(categories.length)
    await expect(page).toHaveTitle(/Forma by Satyam/)
    await expect(page.getByRole('button', { name: 'Forma by Satyam, home' })).toBeVisible()
    await expect(page.locator('header .brand')).toBeVisible()
    await expect(page.locator('footer .byline')).toHaveText('by Satyam')
    await expect(page.locator('footer .note')).toHaveText('AI and software subscriptions, paid in USDT.')
    await expect(page.locator('body')).not.toContainText(/\b(?:sample|demo)\b/i)
    await expect(page.locator('dialog')).toHaveCount(1)
    await expect(page.locator('dialog')).not.toBeVisible()
    await expect(page.locator('.product-open:enabled')).toHaveCount(17)
    await expect(page.locator('.offer .add')).toHaveCount(16)
    await expect(page.locator('.topics button:enabled')).toHaveCount(6)
    await expect(page.locator('script[type=module]')).toHaveCount(1)
    expect(scripts.every(url => new URL(url).origin === new URL(page.url()).origin)).toBe(true)
    await expect(page.locator('h1:visible')).toHaveText('Subscriptions')
    await expect(page.getByRole('list', { name: 'Subscriptions' })).toHaveCount(1)
    await expect(page.locator('main ul')).toHaveCount(1)
    await expect(page.locator('main')).not.toContainText(
      /Top picks|Under 10|More subscriptions|View all/i,
    )
    await expect(page.locator('img[src*="tags.webp"]')).toHaveCount(0)
    const cards = await page.locator('main ul > .offer').evaluateAll((offers) =>
      offers.map((el) => ({
        id: el.getAttribute('data-offer'),
        amount: el.querySelector('.price')?.textContent,
        name: el.querySelector('h2')?.textContent,
        term: el.querySelector('.validity')?.textContent,
        method: el.querySelector('.method span:last-child')?.textContent,
        panel: getComputedStyle(el.querySelector('.terms')!).backgroundColor,
      })),
    )
    const ids = cards.map((item) => item.id)
    expect(new Set(ids).size).toBe(ids.length)
    expect(ids).toHaveLength(17)
    const available = catalog.filter((item) => item.available).map((item) => item.id)
    expect(new Set(ids)).toEqual(new Set([...available, 'apple-music', 'replit-core']))
    expect(cards).toEqual(
      subscriptions.map((item) => ({
        id: item.id,
        amount: (item.price / 100).toFixed(2) + ' USDT',
        name: item.name,
        term: item.validity,
        method: item.delivery,
        panel: 'rgb(255, 255, 255)',
      })),
    )
    expect(cards.filter((item) => item.name?.startsWith('ChatGPT'))).toHaveLength(3)
    expect(subscriptions.filter((item) => item.price < 1000)).toHaveLength(4)
  }
})

test('Artwork, reading order and pricing fit phone, wide and enlarged layouts', async ({
  page,
}) => {
  await page.goto('/home/')
  // These limits describe the list itself. site.spec.ts covers the hero above it.
  await page.addStyleTag({ content: '.hero, .utility { display: none }' })
  const count = await page.evaluate(async () => {
    await document.fonts.ready
    await Promise.all(
      Array.from(document.images, (img) => {
        img.loading = 'eager'
        return img.decode()
      }),
    )
    return Array.from(document.querySelectorAll<HTMLImageElement>('.picture img:first-child')).filter(
      (img) => {
        const mark = img.parentElement?.querySelector<HTMLImageElement>('.inlay')
        return img.naturalWidth === 1536 && img.naturalHeight === 960 &&
          mark?.currentSrc === (img.closest('.offer')?.getAttribute('data-offer') === 'replit-core'
            ? new URL('/home/enamel/replit.svg', location.href).href
            : img.currentSrc.replace(/\.webp$/, '.svg')) &&
          mark.naturalWidth === img.naturalWidth && mark.naturalHeight === img.naturalHeight
      },
    ).length
  })
  expect(count).toBe(17)
  for (const [width, height] of [
    [320, 720],
    [351, 482],
    [360, 720],
    [360, 800],
    [386, 895],
    [390, 664],
    [390, 844],
    [412, 915],
    [430, 932],
    [600, 860],
    [640, 360],
    [800, 360],
    [844, 390],
    [932, 430],
    [768, 1024],
    [1024, 768],
    [1280, 800],
    [1440, 960],
  ]) {
    await page.setViewportSize({ width, height })
    const failures = await page.evaluate(() => {
      const issues: string[] = []
      const root = document.documentElement
      const q = (s: string) => document.querySelector(s)!.getBoundingClientRect()
      const cards = Array.from(document.querySelectorAll<HTMLElement>('.offer'))
      for (const size of [100, 112.5, 125, 150, 200]) {
        root.style.fontSize = size + '%'
        const add = (message: string) => issues.push(size + '% ' + message)
        if (root.scrollWidth > innerWidth) add('page overflow')
        const tools = q('.tools')
        if (tools.width && q('.masthead .brand').right > tools.left) add('brand and tools overlap')
        const heading = q('h1')
        const sort = q('.sort')
        if (heading.right > sort.left && heading.bottom > sort.top) add('title and sort overlap')
        if (innerWidth <= 430 && q('.offer').top > 430) add('navigation hides the first offer')
        if (size === 100) {
          const first = cards[0].getBoundingClientRect()
          const firstRow = cards.filter((el) => el.getBoundingClientRect().top === first.top)
          const wide = innerWidth >= 768 || (innerHeight <= 496 && innerWidth >= 640)
          if (firstRow.length !== (wide ? 4 : 2)) add('unexpected columns')
          // Two whole rows only fit once the screen is tall enough for them.
          if (innerHeight >= 600 && cards[3].getBoundingClientRect().bottom > innerHeight) add('first four offers clipped')
          if (first.top > 260 && innerWidth <= 430) add('phone header too tall')
          const tabs = q('.tabs')
          if (tabs.height && first.bottom > tabs.top) add('first row hidden behind the tabs')
          if (
            innerHeight >= 915 &&
            innerWidth <= 430 &&
            cards[5].getBoundingClientRect().bottom > innerHeight
          ) add('third row clipped on tall phone')
          for (const btn of document.querySelectorAll('.topics button, .sort, .favorite')) {
            const box = btn.getBoundingClientRect()
            if (box.width < 47.9 || box.height < 47.9) add('small target ' + btn.className)
          }
        }
        for (const el of cards) {
          const rect = (s: string) => el.querySelector(s)!.getBoundingClientRect()
          const price = rect('.price'),
            stock = el.hasAttribute('data-unavailable'),
            plus = rect(stock ? '.stock-label' : '.add'),
            name = rect('h2')
          if (el.scrollWidth > el.clientWidth + 1) add('overflow ' + el.dataset.offer)
          if (price.right > plus.left + 0.1 && price.bottom > plus.top + 0.1) add('price and add overlap ' + el.dataset.offer)
          if (rect('.price strong').bottom < rect('.price span').top) add('USDT wrapped')
          if (rect('h2').height > parseFloat(getComputedStyle(el.querySelector('h2')!).fontSize) * 1.5)
            add('name wrapped ' + el.dataset.offer)
          if (!stock && (plus.width < 47.9 || plus.height < 47.9)) add('small add target')
          if (name.top < rect('.picture').bottom || price.top < rect('.facts').bottom)
            add('stack overlap')
        }
      }
      root.style.removeProperty('font-size')
      return issues
    })
    expect.soft(failures, width + 'px').toEqual([])
    if (width <= 430) {
      const first = page.locator('.offer').first()
      const beforeSearch = await first.boundingBox()
      // The field opens over the header row, so opening it must not move the list.
      const field = await openSearch(page)
      await expect(field).toBeFocused()
      expect(await first.boundingBox(), width + 'px search layout').toEqual(beforeSearch)
      await field.press('Escape')
      await expect(page.locator('.search input')).toBeHidden()
    }
  }
  await page.setViewportSize(phone)
  await audit(page)
})

test('Phone navigation, saved items and the local bag', async ({page}) => {
  await page.goto('/home/')
  const offers = page.locator('.offer:visible')
  for (const topic of [...categories.slice(1), 'All']) {
    await page.locator('[data-topic="' + topic + '"]').tap()
    await expect(offers).toHaveCount(subscriptions.filter(x => topic === 'All' || topicsFor(x).some(t => t === topic)).length)
    await expect(page.locator('.topics [aria-current=true]')).toHaveText(topic)
  }
  const field = await openSearch(page)
  await expect(field).toBeFocused()
  await field.fill('spotify')
  await expect(offers).toHaveCount(1)
  await offers.locator('.favorite').tap()
  await offers.locator('.add').tap()
  // Leaving search clears the query and gives the header back.
  await page.locator('.search .dismiss').tap()
  await savedControl(page).tap()
  await expect(offers).toHaveCount(1)
  await bagControl(page).tap()
  await expect(page.locator('.subtotal')).toContainText('24.90 USDT')
  await page.locator('.line-details').tap()
  await expect(page.locator('.sheet-add')).toHaveText('Back to bag')
  await page.locator('.sheet-add').tap()
  await page.locator('.line-remove').tap()
  await expect(page.locator('.bag-empty')).toBeVisible()
  await page.locator('.bag-back').tap()
  await expect(offers).toHaveCount(1)
  await page.locator('[data-topic=All]').tap()
  await page.locator('.sort').tap()
  await page.getByRole('button', { name: 'Price low to high' }).tap()
  await expect(offers.first().locator('strong')).toHaveText('7.90')
})

test('A shared subscription has one price, one saved state and one bag entry across categories', async ({ page }) => {
  await page.goto('/')
  const offers = page.locator('.offer:visible')
  const plus = page.locator('[data-offer=chatgpt-plus]')
  const names = offers.locator('.product-open')
  const choose = (label: string) => page.locator('[data-topic="' + label + '"]').tap()
  const order = await names.allTextContents()
  await choose('Code')
  expect((await names.allTextContents()).slice(0, 2)).toEqual(['Cursor Pro', 'GitHub Copilot'])
  await plus.locator('.favorite').tap()
  await plus.locator('.product-open').tap()
  await expect(page.locator('.product-category')).toHaveText('Code · AI tools')
  await expect(page.locator('#product-description')).toContainText('code snippet')
  await expect(page.locator('.product-category img')).toHaveAttribute('src', '/home/signature/code.webp')
  await page.locator('.sheet-add').tap()
  await page.getByRole('button', { name: 'View bag', exact: true }).tap()
  await expect(page.locator('dialog')).toBeHidden()
  await expect(page.locator('#bag-title')).toContainText('Your bag')
  await expect(page.locator('.subtotal')).toContainText('19.90 USDT')
  await expect(page.locator('.bag-line')).toHaveCount(1)
  await page.locator('.bag-back').tap()
  await expect(page.locator('#catalog-title')).toHaveText('Code')
  await choose('Design')
  await expect(names).toHaveText(['Figma Pro', 'Adobe Firefly', 'ChatGPT Plus', 'Gemini Pro'])
  await expect(plus.locator('.favorite')).toHaveAttribute('aria-pressed', 'true')
  await expect(plus.locator('.add')).toHaveAttribute('aria-pressed', 'true')
  await plus.locator('.product-open').tap()
  await expect(page.locator('#product-description')).toContainText('Create images')
  await expect(page.locator('.sheet-total .price')).toHaveText('19.90 USDT')
  await expect(page.locator('.sheet-add')).toHaveText('View bag')
  await page.locator('.sheet-close').tap()
  await page.locator('.sort').tap()
  await page.getByRole('button', { name: 'Price high to low' }).tap()
  await choose('Work')
  const prices = (await offers.locator('.price strong').allTextContents()).map(Number)
  expect(prices).toEqual(prices.slice().sort((a,b) => b-a))
  await page.locator('.sort').tap()
  await page.getByRole('button', { name: 'Recommended' }).tap()
  expect((await names.allTextContents()).slice(0, 2)).toEqual(['Notion Plus', 'Dropbox Plus'])
  await choose('All')
  await expect(names).toHaveText(order)
  await expect(bagControl(page)).toHaveAccessibleName('Bag, 1 item')
})

test('View bag returns to the same mobile query and category when browsing resumes', async ({ page }) => {
  await page.emulateMedia({ reducedMotion: 'reduce' })
  await page.goto('/')
  await page.locator('[data-topic=Code]').tap()
  await (await openSearch(page)).fill('chatgpt')
  await page.locator('[data-offer=chatgpt-plus] .product-open').tap()
  await page.locator('.sheet-add').tap()
  await page.getByRole('button', { name: 'View bag', exact: true }).tap()
  await expect(page.locator('.subtotal')).toContainText('19.90 USDT')
  await page.getByRole('button', { name: 'Back to browsing' }).tap()
  await expect(page.getByRole('searchbox')).toHaveValue('chatgpt')
  await expect(page.locator('.topics [aria-current=true]')).toHaveText('Code')
  await expect(page.locator('.offer:visible .product-open')).toHaveText(['ChatGPT Plus', 'ChatGPT Pro'])
})

test('Bag rows keep titles and complete prices clear of removal at small and large widths', async ({ page }) => {
  await page.goto('/')
  await page.evaluate(()=>document.fonts.ready)
  await addAllOffers(page)
  await bagControl(page).tap()
  await expect(page.locator('.bag-line:visible')).toHaveCount(16)
  for (const width of [320, 360, 390, 430, 550, 768, 1440]) {
    await page.setViewportSize({ width, height: 844 })
    const problems = await page.evaluate(() => {
      const issues: string[] = []
      const root = document.documentElement
      for (const size of [100, 125, 150, 200]) {
        root.style.fontSize = size + '%'
        if (root.scrollWidth > innerWidth) issues.push('overflow at ' + size)
        for (const card of document.querySelectorAll<HTMLElement>('.bag-line')) {
          const box = (s: string) => card.querySelector(s)!.getBoundingClientRect()
          const add = box('.line-remove')
          const title = box('.line-name')
          const price = box('.line-price')
          const problem = (s: string) => issues.push(card.dataset.item + ' ' + size + '% ' + s)
          if (add.width < 47.9 || add.height < 47.9) problem('small hit area')
          if (title.bottom > add.top && title.top < add.bottom && title.right > add.left) problem('name overlaps action')
          if (price.bottom > add.top && price.top < add.bottom && price.right > add.left) problem('price')
          if (box('.line-art').right > title.left && box('.line-art').bottom > title.top + 1) problem('art')
          if (card.scrollWidth > card.clientWidth + 1) problem('card overflow')
        }
      }
      root.style.removeProperty('font-size')
      return issues
    })
    expect.soft(problems, String(width)).toEqual([])
  }
})

test('Add, confirmation and removal preserve the price, total and focus', async ({ page }) => {
  await page.goto('/home/')
  const first = page.locator('[data-offer="chatgpt-plus"]')
  const second = page.locator('[data-offer="claude-pro"]')
  const bag = bagControl(page)
  const add = first.locator('.add')
  const sheetAdd = page.locator('.sheet-add')
  const price = page.locator('.sheet-total .price')
  for (const width of [360, 390, 430, 1440]) {
    await page.setViewportSize({ width, height: width === 360 ? 720 : 900 })
    await add.tap()
    await expect(add.locator('.tick')).toHaveCSS('opacity', '1')
    await expect(add.locator('.plus')).toHaveCSS('opacity', '0')
    await expect(bag).toHaveAccessibleName('Bag, 1 item')
    // The count follows the artwork's copy, so it lands a moment after the tap.
    await expect(bag.locator('b')).toHaveText('1')
    await second.locator('.product-open').tap()
    await expect(price).toHaveText('18.50 USDT')
    await expect(page.locator('.price-label')).toBeVisible()
    await sheetAdd.tap()
    await expect(page.locator('.in-bag')).toBeVisible()
    await expect(sheetAdd).toHaveAccessibleName('View bag')
    await expect(price).toHaveText('18.50 USDT')
    await page.goBack()
    await expect(bag).toHaveAccessibleName('Bag, 2 items')
    await bag.tap()
    await expect(page.locator('.subtotal')).toContainText('38.40 USDT')
    const remove = page.getByRole('button',{name:'Remove ChatGPT Plus from bag'})
    await remove.tap()
    const undo = page.getByRole('button',{name:'Undo removal of ChatGPT Plus'})
    await expect(undo).toBeFocused()
    await expect(page.locator('.subtotal')).toContainText('18.50 USDT')
    await undo.tap()
    await expect(page.locator('.subtotal')).toContainText('38.40 USDT')
    await remove.tap()
    await page.locator('.line-remove').tap()
    await expect(page.locator('.bag-empty')).toBeVisible()
    await expect(bag.locator('b')).toBeHidden()
    await page.locator('.bag-back').tap()
    await expect(add).toHaveAccessibleName('Add ChatGPT Plus to bag')
    await expect(add.locator('.plus')).toHaveCSS('opacity', '1')
  }
})

test('The phone tabs and search stay in reach and return to the browsing position', async ({ page }) => {
  await page.goto('/home/')
  await page.evaluate(() => document.fonts.ready)
  for (const width of [320, 360, 390, 430]) {
    await page.setViewportSize({ width, height: 844 })
    const tabs = page.locator('.tabs a')
    await expect(tabs).toHaveCount(4)
    for (const tab of await tabs.all()) {
      const box = (await tab.boundingBox())!
      expect(box.width).toBeGreaterThanOrEqual(48)
      expect(box.height).toBeGreaterThanOrEqual(48)
    }
    // The header carries search and Saved on a phone. Bag stays in the tabs.
    await expect(page.locator('.masthead .tools .find')).toBeVisible()
    await expect(page.locator('.masthead .tools .saved')).toBeVisible()
    await expect(page.locator('.masthead .tools .bag')).toBeHidden()
    // Tap at the user's viewport coordinate. Locator auto-scroll can move
    // the document before the fixed button receives its first pointer event.
    const bag = (await bagControl(page).boundingBox())!
    const touchBag = () => page.touchscreen.tap(bag.x + bag.width / 2, bag.y + bag.height / 2)
    await page.evaluate(() => scrollTo(0, 640))
    expect((await page.locator('.sky').boundingBox())!.y).toBe(0)
    await touchBag()
    await expect(page.locator('.bag-empty h2')).toHaveText('Your bag is empty')
    await expect(page.locator('.topics')).toBeHidden()
    expect(await page.evaluate(() => scrollY)).toBe(0)
    await page.locator('.bag-back').tap()
    await expect.poll(() => page.evaluate(() => scrollY)).toBe(640)
    await page.locator('.masthead .brand').tap()
    expect(await page.evaluate(() => scrollY)).toBe(0)
    const initial = (await page.locator('.offer').first().boundingBox())!.y
    const field = await openSearch(page)
    await expect(field).toBeFocused()
    expect((await page.locator('.offer').first().boundingBox())!.y).toBe(initial)
    await field.fill('not-a-product')
    await expect(page.locator('.empty h2')).toHaveText('No matches')
    await page.locator('.clear').tap()
    await expect(field).toBeFocused()
    await expect(page.locator('.offer:visible')).toHaveCount(17)
    await field.press('Escape')
    await expect(page.locator('.search input')).toBeHidden()
  }
  await savedControl(page).tap()
  await expect(page.locator('.empty h2')).toHaveText('Nothing saved yet')
  await audit(page)
  await page.getByRole('button', { name: 'Browse subscriptions' }).tap()
  await expect(page.locator('h1:visible')).toHaveText('Subscriptions')
  await expect(page.locator('.offer:visible')).toHaveCount(17)
})

test('The first product, its price, search and Bag start in view at every working size', async ({ page }) => {
  await page.goto('/')
  await page.evaluate(() => document.fonts.ready)
  for (const [width, height] of [[351, 482], [390, 664], [390, 844], [1280, 800]] as const) {
    await page.setViewportSize({ width, height })
    const state = await page.evaluate(() => {
      const box = (selector: string) => document.querySelector(selector)!.getBoundingClientRect()
      const card = box('.offer')
      const price = box('.offer .cost')
      const tabs = box('.tabs')
      return {
        cardTop: Math.round(card.top),
        priceBottom: Math.round(price.bottom),
        floor: Math.round(tabs.height ? tabs.top : innerHeight),
        sticky: getComputedStyle(document.querySelector('.sky')!).position === 'sticky',
        search: box('.search input').width > 0 || box('.tools .find').width > 0,
      }
    })
    const name = width + 'x' + height
    expect.soft(state.cardTop, name).toBeLessThanOrEqual(width >= 768 ? 520 : 240)
    expect.soft(state.priceBottom, name).toBeLessThanOrEqual(state.floor)
    expect.soft(state.sticky, name).toBe(true)
    expect.soft(state.search, name).toBe(true)
    await page.evaluate(() => scrollTo(0, 900))
    expect.soft((await page.locator('.sky').boundingBox())!.y, name).toBe(0)
    await expect.soft(bagControl(page), name).toBeInViewport()
    await expect.soft(page.locator('.search input:visible, .tools .find:visible').first(), name).toBeInViewport()
    await page.evaluate(() => scrollTo(0, 0))
  }
})

test('Sorting is explicit and reversible with touch and keyboard', async ({ page }) => {
  await page.goto('/home/')
  const names = page.locator('.offer:visible h2')
  const initial = await names.allTextContents()
  const sort = page.locator('button.sort')
  const menu = page.locator('#sort-options')
  await sort.tap()
  await expect(menu).toBeVisible()
  expect(await names.allTextContents()).toEqual(initial)
  await page.touchscreen.tap(66, 253)
  await expect(menu).toBeHidden()
  await expect(page.locator('dialog')).toBeHidden()
  await sort.press('Enter')
  await expect(menu.locator('[aria-pressed=true]')).toBeFocused()
  await page.keyboard.press('ArrowUp')
  await page.keyboard.press('Enter')
  await expect(sort).toBeFocused()
  expect(await names.allTextContents()).toEqual([...initial.slice(0,-1).sort((a,b) => a.localeCompare(b, 'en')), 'Replit Core'])
  await sort.tap()
  await menu.getByText('Price high to low').tap()
  const amounts = (await page.locator('.offer:not([data-unavailable]) .price strong').allTextContents()).map(Number)
  expect(amounts).toEqual([...amounts].sort((a,b) => b-a))
  await sort.tap()
  await page.keyboard.press('Escape')
  await expect(sort).toBeFocused()
  await expect(menu).toBeHidden()
  await page.setViewportSize({width: 1366, height: 768})
  await expect(page.locator('.tabs')).toBeHidden()
  await expect(page.locator('.masthead .tools')).toBeVisible()
  await expect(page.getByRole('searchbox')).toBeVisible()
  await sort.click()
  await audit(page)
  await menu.getByText('Recommended').click()
  expect(await names.allTextContents()).toEqual(initial)
  await page.setViewportSize({width: 320, height: 568})
  await page.evaluate(() => { document.documentElement.style.fontSize = '200%' })
  await sort.tap()
  await expect(menu).toBeVisible()
  for (const option of await menu.getByRole('button').all()) {
    const area = (await option.boundingBox())!
    expect(area.x).toBeGreaterThanOrEqual(0)
    expect(area.x + area.width).toBeLessThanOrEqual(320)
    expect(area.y).toBeGreaterThanOrEqual(0)
    expect(area.y + area.height).toBeLessThanOrEqual(568)
  }
  await menu.getByText('Recommended').tap()
  await expect(menu).toBeHidden()
})

test('Search, categories and native Back leave the correct products in view', async ({ page }) => {
  await page.goto('/home/')
  await page.locator('[data-topic="AI tools"]').tap()
  const field = await openSearch(page)
  await field.fill('claude')
  await expect(page.locator('.offer:visible')).toHaveCount(2)
  await page.locator('.offer:visible .product-open').first().tap()
  await expect(page.getByRole('dialog')).toBeVisible()
  await page.goBack()
  await expect(page.getByRole('dialog')).toHaveCount(0)
  await expect(field).toHaveValue('claude')
  await expect(page.locator('.offer:visible')).toHaveCount(2)
  await page.setViewportSize({ width: 844, height: 390 })
  await expect(field).toHaveValue('claude')
  await page.setViewportSize(phone)
  await expect(field).toHaveValue('claude')
  await page.locator('[data-topic=Work]').tap()
  await expect(page.locator('.search input')).toHaveValue('')
  await expect(page.locator('.topics [aria-current]')).toHaveText('Work')
  await expect(page.locator('.offer:visible')).toHaveCount(subscriptions.filter(i => topicsFor(i).includes('Work')).length)
})
