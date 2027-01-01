import {test, expect, type Page} from '@playwright/test'
import { addAllOffers, audit, bagControl, phone, serveBuild } from './app'
serveBuild()
test.use({viewport:phone, hasTouch:true, isMobile:true, actionTimeout:22000})
test.setTimeout(150000)

async function mixed(page:Page) {
  await page.goto('/')
  await page.locator('[data-offer=chatgpt-plus] .add').tap()
  await page.locator('[data-offer=figma-pro] .add').tap()
  await bagControl(page).tap()
  await page.locator('.bag-next').tap()
  await expect(page.locator('#purchase-title')).toHaveText('Checkout')
}

test('Mixed bag goes straight to on-site checkout with no address or payment', async ({page})=>{
  const errors:string[] = []
  const writes:string[] = []
  page.on('pageerror', e=>errors.push(e.message))
  page.on('request', r=>{
    if (!['GET','HEAD'].includes(r.method()) || /@|%40/.test(r.url())) writes.push(r.url())
  })
  await mixed(page)
  const purchase=page.locator('.purchase:has(#purchase-title)')
  await expect(purchase.locator('input,form')).toHaveCount(0)
  await expect(purchase.locator('.delivery-place')).toContainText('Delivery on Forma')
  await expect(purchase.locator('.delivery-place')).toContainText('Order details')
  await expect(purchase).not.toContainText(/email|recipient|inbox|step [12] of 2/i)
  await expect(purchase.locator('.purchase-total')).toContainText('34.80 USDT')
  await expect(purchase.locator('.review-timing')).toHaveCount(2)
  await audit(page)
  await purchase.locator('.bag-help').tap()
  const panel=page.locator('.bag-panel')
  await expect(panel).toHaveAccessibleName('Delivery help')
  await expect(panel).toContainText('Open the invitation from your order page')
  await expect(panel).not.toContainText(/email|inbox/i)
  await page.keyboard.press('Escape')
  await expect(panel).toHaveCount(0)
  await expect(purchase.locator('.bag-help')).toBeFocused()
  const next=purchase.locator('.purchase-next')
  await next.tap()
  await expect(page.locator('.payment-page')).toBeVisible()
  await expect(page.locator('.pay-confirm')).toHaveText('Pay 34.80 USDT')
  await expect(page.locator('#payment-info')).toContainText('Simulated payment')
  await audit(page)
  expect(await page.evaluate(()=>JSON.stringify([localStorage,sessionStorage,history.state,location.href]))).not.toContain('@example.com')
  await page.goBack()
  await expect(next).toBeFocused()
  await page.goBack()
  await expect(purchase).toHaveCount(0)
  await expect(page.locator('.bag-next')).toBeFocused()
  await expect(page.locator('.bag-line')).toHaveCount(2)
  expect(errors).toEqual([])
  expect(writes).toEqual([])
})

test('Buy now lets shoppers adjust seats without collecting email or editing the bag',async({page})=>{
  await page.goto('/')
  await page.locator('[data-offer=chatgpt-plus] .add').tap()
  await page.locator('[data-offer=figma-pro] .product-open').tap()
  await page.locator('.sheet-buy').tap()
  const purchase=page.locator('.purchase:has(#purchase-title)')
  await purchase.locator('.increase').tap()
  await expect(purchase.locator('input')).toHaveCount(0)
  await expect(purchase.locator('.purchase-total')).toContainText('29.80 USDT')
  await expect(purchase.locator('.purchase-info')).toContainText('2 × 30 days')
  await purchase.locator('.purchase-next').tap()
  await expect(page.locator('.payment-total strong')).toContainText('29.80 USDT')
  await page.goBack()
  await purchase.locator('.decrease').tap()
  await expect(purchase.locator('.purchase-next')).toHaveText('Continue to payment')
  await expect(purchase.locator('.purchase-total')).toContainText('14.90 USDT')
  await purchase.locator('.purchase-next').tap()
  await expect(page.locator('.payment-total strong')).toContainText('14.90 USDT')
  await page.goBack()
  await page.goBack()
  await expect(page.locator('.sheet-buy')).toBeFocused()
  await page.locator('.sheet-close').tap()
  await bagControl(page).tap()
  await expect(page.locator('.bag-line')).toHaveCount(1)
  await expect(page.locator('.subtotal')).toContainText('19.90 USDT')
})

test('Back, Forward, Edit bag and reload restore the correct view and subtotal',async({page})=>{
  await mixed(page)
  const purchase=page.locator('.purchase:has(#purchase-title)')
  await page.goBack()
  await expect(purchase).toHaveCount(0)
  await page.goForward()
  await expect(purchase.locator('h1')).toHaveText('Checkout')
  await purchase.getByRole('button',{name:'Edit bag'}).tap()
  await expect(purchase).toHaveCount(0)
  await page.locator('[data-item=figma-pro] .line-remove').tap()
  await page.locator('.bag-next').tap()
  await expect(purchase.locator('.purchase-total')).toContainText('19.90 USDT')
  await expect(purchase.locator('.review-line')).toHaveCount(1)
  await page.reload()
  await expect(purchase).toHaveCount(0)
  await expect(page.locator('.bag-next')).toBeVisible()
  await expect.poll(()=>page.evaluate(()=>history.state?.purchase)).toBeUndefined()
  await page.goBack()
  await expect(bagControl(page)).toBeVisible()
})

test('All five access types use the site order page, including account credentials',async({page})=>{
  await page.goto('/')
  await addAllOffers(page)
  await bagControl(page).tap()
  await page.locator('.bag-next').tap()
  const purchase=page.locator('.purchase:has(#purchase-title)')
  await expect(purchase.locator('input')).toHaveCount(0)
  await expect(purchase.locator('.review-line')).toHaveCount(16)
  await expect(purchase.locator('.purchase-total')).toHaveCount(1)
  await expect(purchase.locator('.purchase-total')).toBeInViewport()
  await expect(purchase.locator('.purchase-next')).toBeInViewport()
  await expect(purchase.locator('.review-line .start-rule')).toHaveCount(16)
  await expect(purchase.locator('.review-list')).toContainText('US accounts only.')
  for (const type of ['Activation link','Redeem link','Redeem code','Team invite','Email & password']) {
    await expect(purchase.locator('.review-list')).toContainText(type)
  }
  await expect(purchase.locator('.review-list')).not.toContainText('Replit')
  await purchase.locator('.bag-help').tap()
  await expect(page.locator('.bag-panel')).toContainText('They will appear on your order page')
})

test('Delivery and totals reflow on phones, landscape, desktop and enlarged text',async({page})=>{
  await mixed(page)
  const purchase=page.locator('.purchase:has(#purchase-title)')
  const sizes=[[320,568],[360,720],[390,844],[430,932],[640,360],[768,1024],[1024,768],[1440,960]]
  for (const [width,height] of sizes) {
    await page.setViewportSize({width,height})
    for (const scale of [100,200]) {
      const geometry = await purchase.evaluate((el,scale)=>{
        document.documentElement.style.fontSize=scale+'%'
        el.scrollTop=el.scrollHeight
        const visible = Array.from(el.querySelectorAll<HTMLElement>('button,.delivery-place,.purchase-money'))
          .filter(t=>t.offsetWidth)
        const controls = visible.filter(t=>t.matches('button'))
        const last = el.querySelector<HTMLElement>('.review-list')!
        const summary = el.querySelector<HTMLElement>('.purchase-summary')!
        const bar=summary.getBoundingClientRect()
        const card=last.getBoundingClientRect()
        return {
          overflow:el.scrollWidth>el.clientWidth+1,
          clipped:visible.filter(t=>t.scrollWidth>t.clientWidth+1).map(t=>t.className),
          small:controls.filter(t=>t.clientWidth<47 || t.clientHeight<47).map(t=>t.className),
          overlap:bar.left<card.right && bar.top < card.bottom-1,
        }
      },scale)
      expect.soft(geometry,width+'px '+scale+'%').toEqual({overflow:false,clipped:[],small:[],overlap:false})
    }
  }
})

test('Every step keeps its total and main button on screen on a small phone',async({page})=>{
  await page.setViewportSize({width:351,height:482})
  await page.goto('/')
  await page.locator('[data-offer=chatgpt-plus] .add').tap()
  await page.locator('[data-offer=figma-pro] .add').tap()
  const onScreen = async (selector:string) => {
    const box=(await page.locator(selector).first().boundingBox())!
    expect(box.y,selector).toBeGreaterThanOrEqual(0)
    expect(box.y+box.height,selector).toBeLessThanOrEqual(482)
  }
  await bagControl(page).tap()
  await expect(page.locator('.subtotal strong')).toContainText('34.80 USDT')
  await onScreen('.bag-summary')
  await onScreen('.bag-next')
  await page.locator('.bag-next').tap()
  // The one total travels with the action, so both stay in view together.
  await expect(page.locator('.purchase-summary .purchase-total')).toContainText('34.80 USDT')
  await onScreen('.purchase-summary .purchase-total')
  await onScreen('.purchase-next')
  await page.locator('.purchase-next').tap()
  await onScreen('.pay-confirm')
  await onScreen('.payment-total')
  // Nothing is left under the bar once the screen is scrolled to its end.
  await page.goBack()
  const clear = await page.locator('.purchase').evaluate(el => {
    el.scrollTop = el.scrollHeight
    const bar = el.querySelector<HTMLElement>('.purchase-summary')!.getBoundingClientRect()
    const list = el.querySelector<HTMLElement>('.review-list')!.getBoundingClientRect()
    return list.bottom <= bar.top + 1
  })
  expect(clear).toBe(true)
})
