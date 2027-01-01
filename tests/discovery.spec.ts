import { test, expect } from '@playwright/test'
import { bagControl, openSearch, phone, savedControl, serveBuild, audit } from './app'

serveBuild()
test.use({ viewport:phone, hasTouch:true, isMobile:true, actionTimeout:25000 })
test.setTimeout(140000)

test('Search ignores punctuation, suggests a correction and can expand scope',async({page})=>{
  await page.goto('/')
  const input = await openSearch(page)
  const results = page.locator('.offer:visible .product-open')
  await input.fill('  chat- gPt ')
  await expect(results).toHaveText(['ChatGPT Plus','ChatGPT Go','ChatGPT Pro'])
  await input.fill('copliot')
  await expect(results).toHaveCount(0)
  await page.getByRole('button',{name:'Search for Copilot'}).tap()
  await expect(results).toHaveText(['GitHub Copilot'])
  await input.fill('coding')
  await expect(results).toContainText(['Cursor Pro','GitHub Copilot'])
  // A category tap clears the query and closes the field, so it opens again.
  await page.locator('[data-topic="Code"]').tap()
  await expect(page.locator('.search input')).toHaveValue('')
  await (await openSearch(page)).fill('Spotify')
  await expect(page.locator('.empty h2')).toHaveText('No matches in Code')
  await page.getByText('Search all subscriptions').tap()
  await expect(input).toHaveValue('Spotify')
  await expect(results).toHaveText(['Spotify Premium'])
  await page.locator('[data-topic="All"]').tap()
  await expect(page.locator('.topics [aria-current]')).toHaveText('All')
})

test('Sort and Saved restore the current list, order and scroll position on Back',async({page})=>{
  await page.goto('/')
  await page.locator('[data-topic="AI tools"]').tap()
  await page.locator('.sort').tap()
  await page.goBack()
  await expect(page.locator('#sort-options')).toBeHidden()
  await page.locator('.sort').tap()
  await page.getByText('Price high to low').tap()
  await expect(page.locator('.sort')).toContainText('Price ↓')
  const order = await page.locator('.offer:visible h2').allTextContents()
  await page.locator('.offer:visible .favorite').first().tap()
  await page.evaluate(()=>scrollTo(0,260))
  const position=await page.evaluate(()=>scrollY)
  // Tap at screen coordinates so locator auto-scroll cannot move the sticky header.
  const target=(await savedControl(page).boundingBox())!
  await page.touchscreen.tap(target.x+target.width/2,target.y+target.height/2)
  await expect(page.locator('#catalog-title')).toHaveText('Saved')
  await page.goBack()
  await expect(page.locator('#catalog-title')).toHaveText('AI tools')
  await expect(page.locator('.offer:visible h2')).toHaveText(order)
  await expect.poll(()=>page.evaluate(()=>scrollY)).toBe(position)
})

test('A restricted offer opens its terms before add. Out-of-stock links remain readable.', async({page})=>{
  await page.goto('/')
  await page.locator('[data-offer=youtube-premium] .add').tap()
  await expect(page.locator('.requirement')).toContainText('US accounts')
  await expect(bagControl(page).locator('b')).toBeHidden()
  await page.locator('.sheet-add').tap()
  await expect(bagControl(page).locator('b')).toHaveText('1')
  await page.goto('/home/#product/replit-core')
  await expect(page.locator('#product-title')).toHaveText('Replit Core')
  await expect(page.locator('.sheet-add')).toBeDisabled()
  await expect(page.locator('.sheet-buy')).toBeHidden()
  await expect(page.locator('.sheet-add')).toHaveText('Out of stock')
})

test('Saved out-of-stock products can be removed safely from the bag with their price excluded',async({page})=>{
  await page.addInitScript(()=>{
    localStorage.setItem('forma.v17.saved',JSON.stringify(['replit-core']))
    localStorage.setItem('forma.v17.bag',JSON.stringify(['chatgpt-plus','replit-core']))
  })
  await page.goto('/')
  await savedControl(page).tap()
  await expect(page.locator('.offer:visible h2')).toHaveText(['Replit Core'])
  await page.locator('.offer:visible .favorite').tap()
  await bagControl(page).tap()
  await expect(page.locator('[data-item=replit-core] .line-access')).toHaveText('Out of stock')
  await expect(page.locator('.bag-next')).toBeDisabled()
  await expect(page.locator('.subtotal strong')).toHaveText('19.90 USDT')
  await page.locator('[data-item=replit-core] .line-remove').tap()
  await expect(page.locator('.bag-next')).toBeEnabled()
  await page.locator('.bag-removed button').tap()
  await expect(page.locator('.bag-next')).toBeDisabled()
  await audit(page)
})

test('A long offer name and three-digit amount fit the card at phone and desktop widths', async ({page})=>{
  await page.goto('/')
  await page.evaluate(async()=>{
    await document.fonts.ready
    const card = document.querySelector('.offer')!
    card.querySelector('.product-open')!.textContent = 'ChatGPT Plus for Creative Teams Annual Edition'
    card.querySelector('.price strong')!.textContent = '149.00'
  })
  for (const width of [320,360,390,430,768,1440]) {
    await page.setViewportSize({width,height:844})
    for (const scale of [100,200]) {
      const fits = await page.locator('.offer').first().evaluate((card,scale)=>{
        document.documentElement.style.fontSize = scale + '%'
        const rect = (q:string) => card.querySelector(q)!.getBoundingClientRect()
        const price = rect('.price'), add = rect('.add')
        const name = card.querySelector<HTMLElement>('.product-open')!
        return document.documentElement.scrollWidth <= innerWidth &&
          name.scrollHeight <= name.clientHeight+1 && rect('.product-open').bottom <= rect('.facts').top+1 &&
          rect('.price strong').right <= rect('.price').right + 1 &&
          (price.right <= add.left+1 || price.bottom <= add.top+1) && add.width >= 47.9 && add.height >= 47.9
      },scale)
      expect.soft(fits, width+'px at '+scale+'%').toBeTruthy()
    }
  }
})

test('Out-of-stock search preserves the item detail but never offers Buy now', async({page})=>{
  await page.goto('/')
  const input = await openSearch(page)
  await input.fill('गाना')
  await expect(page.locator('.offer:visible')).toHaveCount(0)
  await input.fill('Replit')
  await expect(page.locator('.offer:visible .stock-label')).toHaveText('Out of stock')
  await expect(page.locator('.offer:visible .add')).toHaveCount(0)
  await page.locator('.offer:visible .product-open').tap()
  await expect(page.locator('.sheet-buy')).toBeHidden()
  await page.goBack()
  await expect(input).toHaveValue('Replit')
  await expect(page.locator('.offer:visible h2')).toHaveText('Replit Core')
})

test('Replit is last in All and Code for every sort and still supports Saved and details',async({page})=>{
  await page.goto('/')
  const card = page.locator('[data-offer="replit-core"]')
  const shown = page.locator('.offer:visible')
  for (const [topic, count] of [['All',17],['Code',7]] as const) {
    await page.locator('[data-topic="'+topic+'"]').tap()
    await expect(shown).toHaveCount(count)
    await expect(shown.last()).toHaveAttribute('data-offer','replit-core')
    for (const order of ['Price low to high','Price high to low','Name A to Z','Recommended']) {
      await page.locator('.sort').tap()
      await page.locator('#sort-options').getByText(order).tap()
      await expect(page.locator('#sort-options')).toBeHidden()
      await expect(shown.last()).toHaveAttribute('data-offer','replit-core')
    }
  }
  await expect(card.locator('.stock-label')).toHaveText('Out of stock')
  await expect(card.locator('.price')).toHaveText('18.90 USDT')
  await expect(card.locator('.validity')).toHaveText('30 days')
  await expect(card.locator('.add')).toHaveCount(0)
  await card.locator('.favorite').tap()
  await savedControl(page).tap()
  await expect(shown).toHaveCount(1)
  await expect(card.locator('.favorite')).toHaveAttribute('aria-pressed','true')
  // The product button covers the full card, including the artwork.
  const art = (await card.locator('.picture').boundingBox())!
  await page.touchscreen.tap(art.x + art.width/2, art.y + art.height/2)
  await expect(page.locator('#product-title')).toHaveText('Replit Core')
  await expect(page.locator('.sheet-add')).toHaveText('Out of stock')
  await expect(page.locator('.sheet-add')).toBeDisabled()
  await expect(page.locator('.sheet-buy')).toBeHidden()
  await page.goBack()
  await expect(bagControl(page).locator('b')).toBeHidden()
  await page.locator('[data-topic=Work]').tap()
  await expect(card).toBeHidden()
})
