import {test,expect,type Page} from '@playwright/test'
import { audit, bagControl, phone, serveBuild } from './app'
serveBuild()
test.use({viewport:phone,isMobile:true,hasTouch:true})
test.setTimeout(120000)

const balance = (page:Page) => page.locator('.wallet-amount [data-wallet-amount]')
async function openWallet(page:Page) {
  await page.goto('/')
  await page.locator('.tabs [data-show=wallet]').tap()
  await expect(page.locator('#wallet-title')).toHaveText('Wallet')
}
async function addMoney(page:Page,amount:string) {
  await page.locator('.wallet-add').tap()
  await page.locator('.wallet-field input').fill(amount)
  await page.locator('.wallet-panel .panel-done').tap()
}

test('The wallet adds money, pays an order from the balance and keeps the screen across a reload',async({page})=>{
  const errors:string[]=[]
  page.on('pageerror',e=>errors.push(e.message))
  await openWallet(page)
  await expect(balance(page)).toHaveText('0.00')
  await expect(page.locator('.wallet-empty')).toBeVisible()
  await audit(page)
  // A custom amount outside the range is refused without leaving the panel.
  await page.locator('.wallet-add').tap()
  await page.locator('.wallet-field input').fill('0.5')
  await page.locator('.wallet-panel .panel-done').tap()
  await expect(page.locator('.wallet-panel-note')).toContainText('between 1 and 10,000 USDT')
  await expect(page.locator('.wallet-panel')).toBeVisible()
  await audit(page)
  await page.getByRole('button',{name:'50.00',exact:true}).tap()
  await page.locator('.wallet-panel .panel-done').tap()
  await expect(balance(page)).toHaveText('50.00')
  await expect(page.locator('.wallet-entry')).toHaveCount(1)
  await expect(page.locator('.wallet-entry').first()).toContainText('+50.00')
  await expect(page.locator('.tabs [data-show=wallet]')).toHaveAttribute('aria-label','Wallet, balance 50.00 USDT')

  await page.locator('.wallet-page .bag-back').tap()
  await expect(page.locator('.wallet-page')).toHaveCount(0)
  await page.locator('[data-offer=chatgpt-plus] .add').tap()
  await bagControl(page).tap()
  await page.locator('.bag-next').tap()
  await page.locator('.purchase-next').tap()
  await expect(page.locator('[data-wallet-note]')).toHaveText('50.00 USDT available · 30.10 left after paying')
  await page.locator('input[value=WALLET]').check()
  await expect(page.locator('.pay-confirm')).toHaveText('Pay 19.90 USDT from wallet')
  await expect(page.locator('.network-hint')).toContainText('No transfer is needed')
  await audit(page)
  await page.locator('.pay-confirm').tap()
  await expect(page.locator('.receipt-network')).toHaveText('Wallet balance')
  await expect(page.locator('.tabs [data-show=wallet]')).toHaveAttribute('aria-label','Wallet, balance 30.10 USDT')

  // The same balance is shown after a reload, and the wallet screen stays open.
  await page.goto('/?show=wallet')
  await expect(balance(page)).toHaveText('30.10')
  await expect(page.locator('.wallet-entry')).toHaveCount(2)
  const ref=await page.locator('.wallet-entry').first().locator('strong').innerText()
  expect(ref).toMatch(/^Order FM-[A-Z0-9]{8}$/)
  await expect(page.locator('.wallet-entry').first()).toContainText('−19.90')
  await page.reload()
  await expect(page.locator('#wallet-title')).toHaveText('Wallet')
  await expect(balance(page)).toHaveText('30.10')
  // Back closes the panel first, then the wallet, and never leaves a second one.
  await page.locator('.wallet-add').tap()
  await expect(page.locator('.wallet-panel')).toBeVisible()
  await page.goBack()
  await expect(page.locator('.wallet-panel')).toHaveCount(0)
  await expect(page.locator('#wallet-title')).toHaveText('Wallet')
  await page.goBack()
  await expect(page.locator('.wallet-page')).toHaveCount(0)
  expect(errors).toEqual([])
})

test('A short balance cannot be selected and a network payment leaves the wallet alone',async({page})=>{
  const errors:string[]=[]
  page.on('pageerror',e=>errors.push(e.message))
  await openWallet(page)
  await addMoney(page,'10')
  await expect(balance(page)).toHaveText('10.00')
  await page.locator('.wallet-page .bag-back').tap()
  await page.locator('[data-offer=chatgpt-plus] .add').tap()
  await bagControl(page).tap()
  await page.locator('.bag-next').tap()
  await page.locator('.purchase-next').tap()
  await expect(page.locator('input[value=WALLET]')).toBeDisabled()
  await expect(page.locator('[data-wallet-note]')).toHaveText('10.00 USDT · 9.90 more needed')
  await expect(page.locator('input[value=TRC20]')).toBeChecked()
  // The network payment still works and does not touch the wallet.
  await page.locator('.pay-confirm').tap()
  await expect(page.locator('.receipt-network')).toHaveText('USDT · TRC20')
  await page.locator('.orders-link').tap()
  await page.locator('.orders-page .shopping-link').tap()
  await page.locator('.tabs [data-show=wallet]').tap()
  await expect(balance(page)).toHaveText('10.00')
  await expect(page.locator('.wallet-entry')).toHaveCount(1)
  expect(errors).toEqual([])
})

test('Wallet fits compact, large and desktop sizes including 200% text',async({page})=>{
  await openWallet(page)
  await addMoney(page,'25')
  for(const [width,height] of [[320,568],[360,720],[390,844],[430,932],[640,360],[768,1024],[1440,900]]) {
    await page.setViewportSize({width,height})
    for(const scale of [200,100]) {
      const bad=await page.locator('.wallet-page').evaluate((el,scale)=>{
        document.documentElement.style.fontSize=scale+'%'
        return [el,...el.querySelectorAll<HTMLElement>('button,.wallet-balance,.wallet-entry,.wallet-amount')]
          .filter(t=>t.offsetWidth && (t.scrollWidth>t.clientWidth+2 || t.matches('button') && (t.offsetHeight<48 || t.offsetWidth<48)))
          .map(t=>t.className)
      },scale)
      expect.soft(bad,'wallet '+width+'px '+scale+'%').toEqual([])
    }
  }
  await page.locator('.wallet-add').tap()
  await expect(page.locator('.wallet-panel')).toBeVisible()
  for(const [width,height] of [[320,568],[390,844],[1440,900]]) {
    await page.setViewportSize({width,height})
    const bad=await page.locator('.wallet-panel').evaluate(el=>
      [el,...el.querySelectorAll<HTMLElement>('button,input,.wallet-presets')]
        .filter(t=>t.offsetWidth && (t.scrollWidth>t.clientWidth+2 || t.matches('button,input') && (t.offsetHeight<48 || t.offsetWidth<48)))
        .map(t=>t.className))
    expect.soft(bad,'top-up '+width+'px').toEqual([])
  }
})
