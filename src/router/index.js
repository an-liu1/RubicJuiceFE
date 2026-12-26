import { restore, canManage, canPublish } from '../session'
import { createRouter, createWebHistory } from 'vue-router'
import HomeView from '../views/HomeView.vue'

const router = createRouter({
  history: createWebHistory(import.meta.env.BASE_URL),
  routes: [
    {
      path: '/contact',
      component: HomeView,
      props: { page: 'contact' },
      meta: { title: 'Contact us' },
    },
    {
      path: '/privacy',
      component: HomeView,
      props: { page: 'privacy' },
      meta: { title: 'Privacy policy' },
    },
    {
      path: '/admin/website',
      component: () => import('../views/WebsiteView.vue'),
      meta: { protected: true, permission: 'cms', title: 'Website Content' },
    },
    {
      path: '/admin/messages',
      component: () => import('../views/MessagesView.vue'),
      meta: { protected: true, permission: 'cms', title: 'Messages' },
    },
    {
      path: '/admin/users',
      component: () => import('../views/UsersView.vue'),
      meta: { title: 'Users and permissions', protected: true, permission: 'users' },
    },
    { path: '/admin/permission-templates', redirect: '/admin/users?tab=templates' },
    {
      path: '/admin/users/:id/permissions',
      redirect: (to) => ({ path: '/admin/users', query: { permissions: to.params.id } }),
    },
    {
      path: '/403',
      component: () => import('../views/DeniedView.vue'),
      meta: { title: 'Access denied' },
    },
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
    if (to.hash && to.name !== 'login') return { el: to.hash, behavior: 'smooth' }
    return { top: 0 }
  },
})

router.beforeEach(async (to) => {
  if (!to.meta.protected) return true
  const user = await restore()
  if (!user) return '/login'
  if (to.meta.permission === 'cms') return canPublish(user) ? true : '/403'
  if (to.meta.permission === 'users') return canManage(user) ? true : '/403'
  return user.home === to.path ? true : user.home
})
router.afterEach((to) => {
  document.title = to.meta.title
    ? `${to.meta.title} | Rubicon Food Products`
    : 'Rubicon Food Products'
})

export default router
