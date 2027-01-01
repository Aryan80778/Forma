import { defineConfig } from 'vite'
import react from '@vitejs/plugin-react'
import { renderStorefront } from './src/home/Home.tsx'
import { renderPage } from './src/site/Pages.tsx'

export default defineConfig({
  server: {
    // The workspace proxy forwards its own public host, so the dev server has to
    // trust this sandbox's preview hosts by name. Exact hosts only: anyone can
    // deploy to *.vercel.run, so a wildcard entry would undo the DNS-rebinding
    // protection Vite's host check provides.
    allowedHosts: ['sb-5yagmxd0aaj3.vercel.run', 'workspace-butzlrw3-a8d9e716883e7685.v0.build'],
  },
  plugins: [
    react(),
    {
      name: 'forma-home',
      configureServer(server) {
        server.middlewares.use((req, _res, next) => {
          const request = req as { url?: string }
          const url = request.url || ''
          if (/^\/(?:index\.html)?(?:\?|$)/.test(url))
            request.url = url.replace(/^\/(?:index\.html)?/, '/home/index.html')
          const page = url.match(/^\/(help)(\?.*)?$/)
          if (page) request.url = '/' + page[1] + '/index.html' + (page[2] ?? '')
          next()
        })
      },
      transformIndexHtml: {
        order: 'pre',
        handler(html) {
          return html.includes('<!--forma-->') ? renderStorefront(html) : renderPage(html)
        },
      },
    },
    {
      // The storefront's own styles override the shared ones, but the build does not keep that order.
      name: 'forma-style-order',
      apply: 'build',
      transformIndexHtml: {
        order: 'post',
        handler(html) {
          const shared = html.match(/\s*<link rel="stylesheet"[^>]*\/assets\/site-[^>]*>/)?.[0]
          if (!shared) throw new Error('The shared stylesheet is missing from the page')
          return html.replace(shared, '').replace(/\s*<link rel="stylesheet"|\s*<\/head>/, next => shared + next)
        },
      },
    },
  ],
  build: { modulePreload: { polyfill: false }, rolldownOptions: { input: ['index.html', 'home/index.html', 'help/index.html', '404.html'] } },
})
