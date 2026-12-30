import { fileURLToPath, URL } from 'node:url'

import { defineConfig } from 'vite'
import vue from '@vitejs/plugin-vue'
import vueDevTools from 'vite-plugin-vue-devtools'
import { pages, siteUrl } from './src/seo.ts'

function pageHtml(html: string, path: string, page: (typeof pages)['/']) {
  return html
    .replaceAll('__PAGE_TITLE__', page.title)
    .replaceAll('__PAGE_DESCRIPTION__', page.description)
    .replaceAll('__PAGE_URL__', siteUrl + path)
}

// https://vite.dev/config/
export default defineConfig({
  plugins: [
    vue(),
    vueDevTools(),
    {
      name: 'page-metadata',
      enforce: 'post',
      transformIndexHtml(html, context) {
        if (context.server) return pageHtml(html, '/', pages['/'])
      },
      generateBundle(_, bundle) {
        const index = bundle['index.html']
        if (index?.type !== 'asset') throw new Error('index.html tidak ditemukan.')
        const template = String(index.source)
        for (const [path, page] of Object.entries(pages)) {
          const source = pageHtml(template, path, page)
          if (path === '/') index.source = source
          else this.emitFile({ type: 'asset', fileName: `${path.slice(1)}.html`, source })
        }
        const urls = Object.keys(pages).map((path) => `  <url><loc>${siteUrl}${path}</loc></url>`)
        this.emitFile({
          type: 'asset',
          fileName: 'sitemap.xml',
          source: `<?xml version="1.0" encoding="UTF-8"?>
<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">
${urls.join('\n')}
</urlset>\n`,
        })
        this.emitFile({
          type: 'asset',
          fileName: 'robots.txt',
          source: `User-agent: *\nAllow: /\nSitemap: ${siteUrl}/sitemap.xml\n`,
        })
      },
    },
  ],
  resolve: {
    alias: {
      '@': fileURLToPath(new URL('./src', import.meta.url)),
    },
  },
})
