import { createRouter, createWebHistory } from 'vue-router'
import { pages, siteUrl, type PagePath } from '@/seo'
import { tools } from '@/tools'
import HomeView from '@/views/HomeView.vue'

const toolViews = {
  '/kompres': () => import('@/views/CompressView.vue'),
  '/pas-foto': () => import('@/views/PhotoView.vue'),
  '/watermark': () => import('@/views/WatermarkView.vue'),
  '/scan': () => import('@/views/ScanView.vue'),
  '/atur-pdf': () => import('@/views/PdfView.vue'),
  '/cetak': () => import('@/views/PrintView.vue'),
}

const router = createRouter({
  history: createWebHistory(import.meta.env.BASE_URL),
  routes: [
    { path: '/', component: HomeView },
    ...tools.map((tool) => ({
      path: tool.path,
      component: toolViews[tool.path],
      props: { title: tool.title },
    })),
    { path: '/:pathMatch(.*)*', redirect: '/' },
  ],
  scrollBehavior: (_to, _from, savedPosition) => savedPosition ?? { top: 0 },
})

router.afterEach((to, _from, failure) => {
  if (failure) return
  const path = to.matched[0]?.path as PagePath
  const { title, description } = pages[path]
  document.title = title
  document.querySelector('meta[name="description"]')?.setAttribute('content', description)
  document.querySelector('link[rel="canonical"]')?.setAttribute('href', siteUrl + path)
  document.querySelector('meta[property="og:title"]')?.setAttribute('content', title)
  document.querySelector('meta[property="og:description"]')?.setAttribute('content', description)
  document.querySelector('meta[property="og:url"]')?.setAttribute('content', siteUrl + path)
})

export default router
