import { Box, FolderOpened, List, Monitor, Odometer } from '@element-plus/icons-vue'
import type { RouteRecordRaw } from 'vue-router'

export const routes: RouteRecordRaw[] = [
  {
    path: '/auth',
    redirect: '/login',
    component: () => import('@/layouts/AuthLayout.vue'),
    children: [
      {
        path: '/login',
        name: 'Login',
        component: () => import('@/views/auth/Login.vue'),
        meta: { title: '登录', public: true }
      },
      {
        path: '/register',
        name: 'Register',
        component: () => import('@/views/auth/Register.vue'),
        meta: { title: '注册', public: true }
      },
      {
        path: '/forgot-password',
        name: 'ForgotPassword',
        component: () => import('@/views/auth/ForgotPassword.vue'),
        meta: { title: '找回密码', public: true }
      }
    ]
  },
  {
    path: '/',
    component: () => import('@/layouts/MainLayout.vue'),
    redirect: '/dashboard',
    children: [
      {
        path: 'dashboard',
        name: 'Dashboard',
        component: () => import('@/views/dashboard/index.vue'),
        meta: { title: '控制台', icon: Odometer }
      },
      {
        path: 'server',
        meta: { title: '云服务器', icon: Monitor },
        children: [
          {
            path: '',
            name: 'ServerList',
            component: () => import('@/views/server/index.vue'),
            meta: { keepAlive: true }
          },
          {
            path: ':id',
            name: 'ServerDetail',
            component: () => import('@/views/server/ServerDetail.vue'),
            meta: { title: '服务器详情' }
          },
          {
            path: ':id(\\d+)/mods/:gameCode([a-z0-9_]+)',
            redirect: { name: 'ServerMods' }
          }
        ]
      },
      {
        path: 'dst',
        meta: { title: '存档管理', icon: FolderOpened },
        children: [
          {
            path: '',
            name: 'DstList',
            component: () => import('@/views/dst/index.vue'),
            meta: { keepAlive: true }
          },
          {
            path: ':id',
            name: 'DstDetail',
            component: () => import('@/views/dst/DstDetail.vue'),
            meta: { title: '存档详情' }
          }
        ]
      },
      {
        path: 'mods',
        meta: { title: '模组管理', icon: Box },
        children: [
          {
            path: ':id(\\d+)?/:gameCode([a-z0-9_]+)?',
            name: 'ServerMods',
            component: () => import('@/views/mod/index.vue'),
            props: true,
            meta: { keepAlive: true }
          }
        ]
      },
      {
        path: 'tasks',
        name: 'TaskCenter',
        component: () => import('@/views/task/index.vue'),
        meta: { title: '任务中心', icon: List, keepAlive: true }
      }
    ]
  },
  {
    path: '/:pathMatch(.*)*',
    name: 'NotFound',
    component: () => import('@/views/error/NotFound.vue'),
    meta: { title: '页面不存在', public: true }
  }
]
