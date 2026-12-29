import { test, expect, type Page } from '@playwright/test'
import { readFile } from 'node:fs/promises'
import { audit, close, open, phone, serveBuild } from './app'
import { brands } from '../src/maker/logos'

serveBuild()
test.use({ viewport: phone, isMobile: true, hasTouch: true })
test.setTimeout(160000)
const btn = (p: Page, name: string) => p.getByRole('button', { name, exact: true })
const asset = (p: Page) => p.locator('.preview-card .v2-art img')
const picker = (p: Page) => p.locator('.upload-actions input[type=file]')
async function ready(p: Page) {
  await expect(p.locator('.preview-card')).toHaveAttribute('aria-busy', 'false', { timeout: 30000 })
  await asset(p).evaluate((element: HTMLImageElement) => element.decode())
}
async function svg(p: Page, body: string, width = 600, height = 350) {
  await picker(p).setInputFiles({
    name: 'upload.svg',
    mimeType: 'image/svg+xml',
    buffer: Buffer.from(
      '<svg xmlns="http://www.w3.org/2000/svg" width="' +
        width +
        '" height="' +
        height +
        '" viewBox="0 0 ' +
        width +
        ' ' +
        height +
        '">' +
        body +
        '</svg>',
    ),
  })
  await ready(p)
}

// A padded lockup at the observed dimensions. The file has no identifying
// name. Only the shape and colors of the extracted mark can give a match.
async function padded(p: Page, id: 'render' | 'replit', encoding: 'jpg' | 'png' | 'transparent') {
  const data = await p.evaluate(
    async ({ id, encoding }) => {
      const mark = new Image()
      mark.src = '/marks/' + id + '.svg'
      await mark.decode()
      const c = document.createElement('canvas')
      c.width = c.height = id === 'render' ? 225 : 554
      const ctx = c.getContext('2d')!
      if (encoding !== 'transparent') {
        ctx.fillStyle = '#fff'
        ctx.fillRect(0, 0, c.width, c.height)
      }
      ctx.fillStyle = '#000'
      if (id === 'render') {
        ctx.drawImage(mark, 11, 93, 38, 38)
        ctx.font = '500 44px sans-serif'
        ctx.fillText('Render', 67, 131, 147)
      } else {
        ctx.drawImage(mark, 18, 218, 118, 118)
        ctx.font = 'bold 97px monospace'
        ctx.fillText('replit', 175, 306, 350)
      }
      return c.toDataURL(encoding === 'jpg' ? 'image/jpeg' : 'image/png', 0.82).split(',')[1]
    },
    { id, encoding },
  )
  return {
    name: 'download.' + (encoding === 'jpg' ? 'jpg' : 'png'),
    mimeType: encoding === 'jpg' ? 'image/jpeg' : 'image/png',
    buffer: Buffer.from(data, 'base64'),
  }
}

test('Automatic icon extraction uses the same output as a selected library logo', async ({
  page,
}) => {
  const writes: string[] = []
  page.on('request', (req) => {
    if (req.method() !== 'GET') writes.push(req.url())
  })
  await open(page, 'studio')
  await ready(page)
  for (const id of ['render', 'replit'] as const) {
    const name = id === 'render' ? 'Render' : 'Replit'
    await btn(page, 'Logo library').tap()
    await page.getByRole('textbox', { name: 'Search logos' }).fill(name.toUpperCase())
    await btn(page, name).tap()
    await ready(page)
    const libraryCover = await asset(page).getAttribute('src')
    expect(libraryCover?.startsWith('data:image/')).toBeTruthy()
    for (const key of ['png', 'jpg', 'transparent'] as const) {
      await picker(page).setInputFiles(await padded(page, id, key))
      await ready(page)
      await expect(page.locator('.current-logo')).toContainText('Library match')
      await expect(page.locator('.current-logo strong')).toHaveText(name)
      await expect(page.getByLabel('Product name')).toHaveValue(name)
      expect((await asset(page).getAttribute('src')) === libraryCover).toBeTruthy()
    }
  }
  expect(writes).toEqual([])
})

test('A manual crop, color and finish are editable after backup and import', async ({
  page,
}, info) => {
  await open(page, 'studio')
  await ready(page)
  await picker(page).setInputFiles(await padded(page, 'replit', 'jpg'))
  await ready(page)
  await btn(page, 'Edit logo').tap()
  const dlg = page.getByRole('dialog')
  await expect(btn(page, 'Clean icon')).toHaveAttribute('aria-pressed', 'true')
  await btn(page, 'My icon').tap()
  await ready(page)
  await expect(dlg.getByRole('switch')).toHaveAttribute('aria-checked', 'true')
  await btn(page, 'Full logo').tap()
  await ready(page)
  await expect(btn(page, 'Outside')).toHaveAttribute('aria-pressed', 'true')
  await btn(page, 'Crop').tap()
  await ready(page)
  await expect(page.locator('.finish-title h2')).toHaveText('Peach silk')
  const grip = btn(page, 'Bottom right')
  const before = await grip.boundingBox()
  await grip.press('Shift+ArrowRight')
  expect((await grip.boundingBox())!.x).toBeGreaterThan(before!.x)
  await btn(page, 'Gloss').tap()
  await btn(page, 'Position').tap()
  await page.getByLabel('Horizontal', { exact: true }).fill('4')
  await dlg.getByLabel('Logo size', { exact: true }).fill('92')
  await ready(page)
  const [icon] = await Promise.all([page.waitForEvent('download'), btn(page, 'Save icon').tap()])
  const bytes = await readFile(await icon.path())
  expect(bytes.readUInt32BE(0)).toEqual(0x89504e47)
  expect(bytes.readUInt32BE(20)).toBeGreaterThan(650)
  await btn(page, 'Done').tap()
  await btn(page, 'Lemon silk').tap()
  await ready(page)
  const edited = await asset(page).getAttribute('src')
  await page.getByLabel('Price in USDT').fill('24.99')
  await btn(page, 'Add to my preview').tap()
  await expect(page.locator('.gallery-v2 li').first()).toContainText('Replit', { timeout: 30000 })
  await page.locator('.gallery-v2 .product-open').first().tap()
  await page.getByText('Edit card').tap()
  await page.locator('.current-logo').waitFor()
  await ready(page)
  expect(edited === (await asset(page).getAttribute('src'))).toBeTruthy()
  await page.getByRole('button', { name: /My cards/ }).tap()
  const [file] = await Promise.all([page.waitForEvent('download'), btn(page, 'Export').tap()])
  const copy = info.outputPath('manual.json')
  await file.saveAs(copy)
  const card = JSON.parse(await readFile(copy, 'utf8'))
  expect(card.format).toBe('forma-card-2')
  expect(card.placement).toMatchObject({ x: 4, surface: 'Gloss', view: 'crop' })
  expect(card.scale).toBe(92)
  await page.locator('dialog input[type=file]').setInputFiles(copy)
  await expect(btn(page, 'Add to my preview')).toBeEnabled({ timeout: 25000 })
  await ready(page)
  expect(edited === (await asset(page).getAttribute('src'))).toBeTruthy()
  await expect(page.getByLabel('Product name')).toHaveValue('Replit')
  await expect(page.getByLabel('Price in USDT')).toHaveValue('24.99')
})

test('Old local cards are upgraded only on save and keep their offer ID and details', async ({
  page,
}) => {
  await open(page, 'studio')
  await ready(page)
  const file = await padded(page, 'render', 'png')
  const item = {
    id: 'custom-old',
    name: 'Render Solo',
    logo: 'custom',
    artwork: 'figma',
    cover: await asset(page).getAttribute('src'),
    description: 'My existing offer',
    category: 'Code',
    price: 2995,
    validity: '41 days',
    available: true,
    delivery: 'Activation link',
    timing: 'Instant',
  }
  const card = {
    item,
    scale: 114,
    cut: false,
    stamp: 22,
    original: 'data:image/png;base64,' + file.buffer.toString('base64'),
  }
  await page.evaluate(
    (data) =>
      new Promise<void>((resolve, reject) => {
        const r = indexedDB.open('forma-v2', 1)
        r.onerror = () => reject(r.error)
        r.onsuccess = () => {
          const tx = r.result.transaction('drafts', 'readwrite')
          tx.objectStore('drafts').put(data)
          tx.oncomplete = () => {
            r.result.close()
            resolve()
          }
          tx.onerror = () => reject(tx.error)
        }
      }),
    card,
  )
  await open(page, 'studio/?edit=custom-old')
  await ready(page)
  await expect(page.locator('.current-logo strong')).toHaveText('Render')
  await expect(page.getByLabel('Product name')).toHaveValue('Render Solo')
  await expect(page.getByLabel('Price in USDT')).toHaveValue('29.95')
  const repaired = await asset(page).getAttribute('src')
  expect(repaired !== item.cover).toBeTruthy()
  await btn(page, 'Edit logo').tap()
  await btn(page, 'See original').tap()
  expect((await page.locator('dialog .proof img').getAttribute('src')) === item.cover).toBeTruthy()
  await close(page)
  await ready(page)
  await page.getByRole('link', { name: 'Store' }).tap()
  const top = page.locator('.gallery-v2 .product-open').first()
  await expect(top).toContainText('Render Solo', { timeout: 25000 })
  expect((await top.locator('img').getAttribute('src')) === item.cover).toBeTruthy()
  await page.locator('.gallery-v2 .quick-add').first().tap()
  await expect(page.locator('.bag-button')).toHaveAccessibleName('Bag 1 item')
  await top.tap()
  await page.getByText('Edit card').tap()
  await btn(page, 'Update preview').tap({ timeout: 25000 })
  await expect(page.locator('.gallery-v2 li')).toHaveCount(17, { timeout: 25000 })
  await expect(top).toContainText('41 days')
  await expect(page.locator('.bag-button')).toHaveAccessibleName('Bag 1 item')
  await page.locator('.bag-button').tap()
  await expect(page.locator('.bag-total')).toContainText('29.95 USDT')
  await close(page)
  expect((await top.locator('img').getAttribute('src')) === repaired).toBeTruthy()
  await top.tap()
  await expect(page.getByText('Edit card')).toHaveAttribute('href', /edit=custom-old/)
})

test('Custom symbols, counters, stacked names and unknown marks remain under user control', async ({
  page,
}) => {
  await open(page, 'studio')
  await ready(page)
  await svg(
    page,
    '<rect width="600" height="350" fill="#fafafa"/><circle cx="105" cy="175" r="70" fill="#bd2b77"/><circle cx="105" cy="175" r="26" fill="white"/><path fill="#202130" d="M238 130h330v85H238z"/>',
  )
  await expect(page.locator('.current-logo')).toContainText('Isolated symbol')
  await btn(page, 'Edit logo').tap()
  const alpha = () =>
    page.locator('.logo-mini img').evaluate(async (img: HTMLImageElement) => {
      await img.decode()
      const canvas = document.createElement('canvas')
      const ctx = canvas.getContext('2d')!
      ctx.drawImage(img, 0, 0, 100, 100)
      return ctx.getImageData(50, 50, 1, 1).data[3]
    })
  expect(await alpha()).toEqual(255)
  await btn(page, 'All white').tap()
  await ready(page)
  expect(await alpha()).toEqual(0)
  await close(page)
  await ready(page)
  expect(await alpha()).toEqual(255)
  await svg(
    page,
    '<rect width="600" height="350" fill="#242d4b"/><path d="M212 32h176v180H212Z M90 266h420v51H90Z" fill="#fff"/>',
  )
  await expect(page.locator('.current-logo')).toContainText('Isolated symbol')
  await expect(page.locator('.finish-title h2')).toHaveText('Rose folds')
  await svg(page, '<rect x="200" y="38" width="180" height="271" rx="18" fill="#00A8D3"/>')
  await expect(page.locator('.current-logo')).toContainText('Full image')
  await expect(page.locator('.current-logo')).not.toContainText('Library match')
  await svg(
    page,
    '<path d="M20 50h150v250H20zm202 0h151v250H222zm202 0h150v250H424z" fill="#6622bb"/>',
  )
  await expect(page.locator('.current-logo')).toContainText('Full image')
})

test('Library search, touch crop, keyboard focus and fit from 320 px to desktop', async ({
  page,
}) => {
  await open(page, 'studio/?logo=render')
  await ready(page)
  const dialog = page.getByRole('dialog')
  await btn(page, 'Logo library').tap()
  await expect(page.locator('.brand-grid button')).toHaveCount(brands.length)
  await page.locator('.brand-grid img').evaluateAll((images) =>
    Promise.all(
      images.map(async (img) => {
        const el = img as HTMLImageElement
        el.loading = 'eager'
        await el.decode()
      }),
    ),
  )
  await audit(page)
  const input = page.getByLabel('Search logos')
  await input.fill('World of pixels')
  await expect(dialog).toContainText('No match')
  await input.press('Escape')
  await expect(input).toHaveValue('')
  await close(page)
  await expect(btn(page, 'Logo library')).toBeFocused()
  await picker(page).setInputFiles(await padded(page, 'render', 'png'))
  await ready(page)
  await btn(page, 'Edit logo').tap()
  await btn(page, 'Crop').tap()
  await ready(page)
  await audit(page)
  const handle = btn(page, 'Bottom right')
  const { x, y, width, height } = (await handle.boundingBox())!
  const cdp = await page.context().newCDPSession(page)
  const contact = async (type: string, px: number) =>
    cdp.send('Input.dispatchTouchEvent', {
      type,
      touchPoints: type === 'touchEnd' ? [] : [{ x: x + width / 2 + px, y: y + height / 2, id: 0 }],
    })
  await contact('touchStart', 0)
  await contact('touchMove', 12)
  await contact('touchMove', 28)
  await contact('touchEnd', 28)
  await expect.poll(async () => (await handle.boundingBox())?.x).toBeGreaterThan(x + 20)
  await cdp.detach()
  await ready(page)
  for (const [width, height] of [
    [320, 568],
    [360, 640],
    [360, 800],
    [390, 844],
    [430, 932],
    [844, 390],
    [768, 960],
    [1440, 960],
  ]) {
    await page.setViewportSize({ width, height })
    await page.evaluate(
      () =>
        new Promise<void>((resolve) =>
          requestAnimationFrame(() => requestAnimationFrame(() => resolve())),
        ),
    )
    const issues = await page.evaluate(() => {
      const issues: string[] = []
      if (document.documentElement.scrollWidth > innerWidth) issues.push('body')
      for (const node of document.querySelectorAll<HTMLElement>(
        '.current-logo,.maker,.maker form,.preview-line,.sheet-content,.tool-foot,.segments,.align-head,.finishes,.sizing',
      )) {
        if (node.scrollWidth > node.clientWidth + 2) issues.push(node.className)
      }
      const submit = document.querySelector('.tool-foot .primary')!.getBoundingClientRect()
      const proof = document.querySelector('.proof')!.getBoundingClientRect()
      if (submit.bottom > innerHeight + 1 || submit.top < 0) issues.push('confirm')
      if (proof.top < 0 || proof.bottom >= submit.top) issues.push('preview')
      return issues
    })
    expect.soft(issues, width + ' x ' + height).toEqual([])
  }
  await page.keyboard.press('Escape')
  await expect(btn(page, 'Edit logo')).toBeFocused()
  await ready(page)
  await expect(page.locator('.current-logo')).toContainText('Library match')
})

test('Malformed imports, empty art and zero area crops cannot overwrite an offer', async ({
  page,
}) => {
  await open(page, 'studio/?logo=replit')
  await ready(page)
  const input = page.getByLabel('Product name')
  const before = await input.inputValue()
  await page.getByRole('button', { name: /My cards/ }).tap()
  await page
    .locator('dialog input[type=file]')
    .setInputFiles({
      name: 'test.json',
      mimeType: 'application/json',
      buffer: Buffer.from('{"format":"forma-card-2","placement":{"view":"crop","rect":{"w":0}}}'),
    })
  await expect(page.getByRole('alert')).toContainText('editable JSON')
  await expect(input).toHaveValue(before)
  await expect(btn(page, 'Add to my preview')).toBeDisabled()
  await btn(page, 'Keep previous').tap()
  await picker(page).setInputFiles({
    name: 'white.svg',
    mimeType: 'image/svg+xml',
    buffer: Buffer.from(
      '<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 90 90"><rect width="90" height="90" fill="white"/></svg>',
    ),
  })
  await expect(page.getByRole('alert')).toContainText('empty')
  await expect(btn(page, 'Save image')).toBeDisabled()
  await btn(page, 'Keep previous').tap()
  await expect(input).toHaveValue(before)
  await expect(btn(page, 'Save image')).toBeEnabled()
})
