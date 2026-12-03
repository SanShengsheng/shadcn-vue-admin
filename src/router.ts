import { createRouter, createWebHashHistory, type RouteLocationNormalized } from 'vue-router'
import { navigation } from '@/data/navigation'

export { navigation } from '@/data/navigation'

const standaloneViews = {
  overview: () => import('@/views/DashboardView.vue'),
  components: () => import('@/views/ComponentExamples.vue'),
}

export const router = createRouter({
  history: createWebHashHistory(),
  routes: [
    ...navigation.map((item) => {
      const view = item.key === 'overview' || item.key === 'components' ? standaloneViews[item.key] : undefined
      return {
        path: item.path,
        name: item.key,
        meta: { label: item.label, labelEn: item.labelEn },
        component: view ?? (() => import('@/views/ManagementView.vue')),
        props: view ? false : (route: RouteLocationNormalized) => ({
          section: item.section ?? item.key,
          query: typeof route.query.q === 'string' ? route.query.q : '',
          statusPreset: item.statusPreset,
        }),
      }
    }),
    { path: '/:pathMatch(.*)*', redirect: '/' },
  ],
})
