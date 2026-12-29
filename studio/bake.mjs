// Reproduce the catalog covers with the exact same renderer as Card Studio.
// Uses only local assets in an isolated Chromium page, with no dev server.
import { chromium } from '@playwright/test'
import { stripTypeScriptTypes } from 'node:module'
import { readFile, writeFile, mkdir } from 'node:fs/promises'
import { resolve, sep } from 'node:path'
import { brands } from '../src/maker/logos.ts'
import { catalog } from '../src/catalog.ts'
const js = stripTypeScriptTypes(await readFile('src/maker/compose.ts', 'utf8'))
const browser = await chromium.launch({ executablePath: process.env.CHROMIUM_PATH || undefined })
try {
  const page = await browser.newPage()
  await page.route('**/*', (route) => {
    const url = new URL(route.request().url())
    if (url.origin !== 'https://art.example') return route.abort()
    if (url.pathname === '/')
      return route.fulfill({
        contentType: 'text/html',
        body: '<!doctype html><title>Catalog artwork</title>',
      })
    if (url.pathname === '/paint.js')
      return route.fulfill({ contentType: 'text/javascript', body: js })
    const path = resolve('public', url.pathname.slice(1))
    if (!path.startsWith(resolve('public') + sep)) return route.abort()
    return route.fulfill({ path })
  })
  await page.goto('https://art.example/')
  await mkdir('public/forma-v2-art', { recursive: true })
  const keys = process.argv.slice(2)
  if (keys.includes('--index')) {
    const index = await page.evaluate(
      async (names) => {
        const art = await import('/paint.js')
        const shapes = {}
        for (const id of names) {
          const mark = await art.prepare(await art.sampleLogo(id))
          shapes[id] = art.silhouette(mark.image)
        }
        return shapes
      },
      brands.map((b) => b.id),
    )
    await writeFile('src/maker/shapes.json', JSON.stringify(index, null, 2) + '\n')
    console.log('Saved logo index for', Object.keys(index).length, 'logos.')
  }
  for (const offer of catalog.filter((o) => !keys.length || keys.includes(o.artwork))) {
    const result = await page.evaluate(async (o) => {
      const art = await import('/paint.js')
      const mark = await art.prepare(await art.sampleLogo(o.logo))
      return art.compose(o.artwork, mark.image, 100)
    }, offer)
    if (!result.startsWith('data:image/webp;base64,')) throw new Error('WebP export unavailable')
    const data = Buffer.from(result.split(',')[1], 'base64')
    await writeFile('public/forma-v2-art/' + offer.artwork + '.webp', data)
    console.log(offer.name, data.length)
  }
} finally {
  await browser.close()
}
