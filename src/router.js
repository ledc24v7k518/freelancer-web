import { createRouter, createWebHistory } from 'vue-router'

const routes = [
  { path: '/login', name: 'login', component: () => import('./views/LoginView.vue'), meta: { guest: true } },
  { path: '/register', name: 'register', component: () => import('./views/RegisterView.vue'), meta: { guest: true } },
  { path: '/check-email', name: 'check-email', component: () => import('./views/CheckEmailView.vue'), meta: { guest: true } },

  // Trang nhận kết quả sau khi quay về từ Google (dùng được cả khi đã hoặc chưa đăng nhập)
  { path: '/auth/google/callback', name: 'google-callback', component: () => import('./views/GoogleCallbackView.vue'), meta: { bare: true, public: true } },
  { path: '/account', name: 'account', component: () => import('./views/AccountView.vue'), meta: { roles: ['freelancer', 'employer'] } },

  { path: '/', name: 'projects', component: () => import('./views/ProjectsView.vue'), meta: { roles: ['freelancer', 'employer'] } },
  { path: '/projects/new', name: 'project-new', component: () => import('./views/ProjectFormView.vue'), meta: { roles: ['employer'] } },
  { path: '/projects/:id/edit', name: 'project-edit', component: () => import('./views/ProjectFormView.vue'), meta: { roles: ['employer'] } },
  { path: '/projects/:id', name: 'project', component: () => import('./views/ProjectDetailView.vue'), meta: { roles: ['freelancer', 'employer'] } },
  // Tuần 5: hồ sơ, tìm kiếm, hồ sơ đã lưu
  { path: '/profile', name: 'profile', component: () => import('./views/ProfileView.vue'), meta: { roles: ['freelancer'] } },
  { path: '/company', name: 'company', component: () => import('./views/CompanyProfileView.vue'), meta: { roles: ['employer'] } },
  { path: '/freelancers', name: 'freelancers', component: () => import('./views/FreelancersView.vue'), meta: { roles: ['employer'] } },
  { path: '/freelancers/:id', name: 'freelancer', component: () => import('./views/FreelancerDetailView.vue'), meta: { roles: ['freelancer', 'employer', 'admin'] } },
  { path: '/companies/:id', name: 'company-public', component: () => import('./views/CompanyDetailView.vue'), meta: { roles: ['freelancer', 'employer', 'admin'] } },
  { path: '/saved', name: 'saved', component: () => import('./views/SavedView.vue'), meta: { roles: ['freelancer', 'employer'] } },
  // Tuần 6: ví và kết quả thanh toán VNPay
  { path: '/wallet', name: 'wallet', component: () => import('./views/WalletView.vue'), meta: { roles: ['freelancer', 'employer'] } },
  { path: '/payment/result', name: 'payment-result', component: () => import('./views/PaymentResultView.vue'), meta: { roles: ['employer'] } },
  // Tuần 7: chat và quản lý tranh chấp
  { path: '/messages/:id?', name: 'messages', component: () => import('./views/ChatView.vue'), meta: { roles: ['freelancer', 'employer'] } },
  { path: '/applications', name: 'applications', component: () => import('./views/MyApplicationsView.vue'), meta: { roles: ['freelancer'] } },

  // Site quản trị: giao diện riêng (AdminLayout), chỉ vai trò admin vào được
  { path: '/admin', name: 'admin-home', component: () => import('./views/AdminDashboardView.vue'), meta: { roles: ['admin'], admin: true } },
  { path: '/admin/users', name: 'admin-users', component: () => import('./views/AdminUsersView.vue'), meta: { roles: ['admin'], admin: true } },
  { path: '/admin/categories', name: 'admin-categories', component: () => import('./views/AdminCategoriesView.vue'), meta: { roles: ['admin'], admin: true } },
  { path: '/admin/projects/:id', name: 'admin-project', component: () => import('./views/ProjectDetailView.vue'), meta: { roles: ['admin'], admin: true } },
  { path: '/admin/account', name: 'admin-account', component: () => import('./views/AccountView.vue'), meta: { roles: ['admin'], admin: true } },
  { path: '/admin/disputes', name: 'admin-disputes', component: () => import('./views/AdminDisputesView.vue'), meta: { roles: ['admin'], admin: true } },
  { path: '/admin/projects', name: 'admin-projects', component: () => import('./views/ProjectsView.vue'), meta: { roles: ['admin'], admin: true } },

  { path: '/:pathMatch(.*)*', name: 'not-found', component: () => import('./views/NotFoundView.vue') },
]

export function createAppRouter(auth) {
  const router = createRouter({
    history: createWebHistory(),
    routes,
    scrollBehavior: () => ({ top: 0 }),
  })

  router.beforeEach(async (to) => {
    await auth.init()

    if (to.meta.public) return true
    if (to.meta.guest) {
      return auth.isLoggedIn ? auth.homePath() : true
    }
    if (to.name === 'not-found') return true
    if (!auth.isLoggedIn) return { name: 'login', query: { redirect: to.fullPath } }

    const roles = to.meta.roles
    if (roles && !roles.includes(auth.role)) return auth.homePath()
    return true
  })

  return router
}
