// Give shared and bookmarked links their own entry document on static hosts.
import { mkdir, readFile, writeFile } from 'node:fs/promises'
const home = await readFile('dist/index.html', 'utf8')
for (const route of [
  'prism',
  'forma',
  'forma-enhanced',
  'forma-v2',
  'forma-classic',
  'studio',
  'sola',
  'original',
  'relay',
]) {
  await mkdir('dist/' + route, { recursive: true })
  const html =
    route === 'prism'
      ? home
          .replace('<title>Forma', '<title>Prism')
          .replace('href="/forma.svg"', 'href="/prism.svg"')
      : ['sola', 'relay'].includes(route)
        ? home
            .replace('<title>Forma', '<title>Sola')
            .replace('href="/forma.svg"', 'href="/sola.svg"')
        : route === 'studio'
          ? home.replace('<title>Forma — Subscriptions', '<title>Card Studio · Forma V2')
          : route === 'forma-v2'
            ? home.replace('<title>Forma', '<title>Forma Version 2')
            : ['forma', 'forma-enhanced'].includes(route)
              ? home.replace('Forma — Subscriptions', 'Forma — AI &amp; software subscriptions')
              : home
  await writeFile('dist/' + route + '/index.html', html)
}
// Both storefront addresses share the same catalog and detail sheet.
await writeFile('dist/index.html', await readFile('dist/home/index.html'))
