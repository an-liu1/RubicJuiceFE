import { restore } from '../session'
import { createRouter, createWebHistory } from 'vue-router'
import HomeView from '../views/HomeView.vue'

const router = createRouter({
  history: createWebHistory(import.meta.env.BASE_URL),
  routes: [
    ...['/admin', '/portal'].map((path) => ({
      path,
      component: () => import('../views/AccountView.vue'),
      meta: { title: 'My account', protected: true },
    })),
    {
      path: '/',
      name: 'home',
      component: HomeView,
      meta: { title: 'Juice Co-Packing' },
    },
    {
      path: '/login',
      name: 'login',
      component: () => import('../views/LoginView.vue'),
      meta: { title: 'Customer Login' },
    },
    {
      path: '/:pathMatch(.*)*',
      redirect: '/',
    },
  ],
  scrollBehavior(to, from, savedPosition) {
    if (savedPosition) return savedPosition
    if (to.hash) return { el: to.hash, behavior: 'smooth' }
    return { top: 0 }
  },
})

router.beforeEach(async (to) => {
  if (!to.meta.protected) return true
  const user = await restore()
  if (!user) return '/login'
  return user.home === to.path ? true : user.home
})
router.afterEach((to) => {
  document.title = to.meta.title
    ? `${to.meta.title} | Rubicon Food Products`
    : 'Rubicon Food Products'
})

export default router
