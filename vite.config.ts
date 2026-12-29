import { defineConfig } from 'vite'
import react from '@vitejs/plugin-react'
import { renderStorefront } from './src/home/Home.tsx'

export default defineConfig({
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
          next()
        })
      },
      transformIndexHtml: {
        order: 'pre',
        handler(html) {
          return html.includes('<!--forma-->') ? renderStorefront(html) : html
        },
      },
    },
  ],
  build: { rolldownOptions: { input: ['index.html', 'home/index.html'] } },
})
