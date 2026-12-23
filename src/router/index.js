import { createRouter, createWebHashHistory } from 'vue-router'
import { loadNewVersion } from '../utils/newVersion'

// Each page is its own chunk, fetched in the background once the first page is up.
const routes = [
  { path: '/', name: 'home', meta: { title: '홈' }, component: () => import(/* webpackChunkName: "home", webpackPrefetch: true */ '../views/HomeView.vue') },
  { path: '/todos', name: 'todos', meta: { title: '할 일 목록' }, component: () => import(/* webpackChunkName: "todos", webpackPrefetch: true */ '../views/TodoView.vue') },
  { path: '/board', name: 'board', meta: { title: '게시판' }, component: () => import(/* webpackChunkName: "board", webpackPrefetch: true */ '../views/BoardView.vue') },
  { path: '/board/:id', name: 'post-detail', meta: { title: '게시판' }, props: true, component: () => import(/* webpackChunkName: "post", webpackPrefetch: true */ '../views/PostDetailView.vue') },
  { path: '/:unknown(.*)*', redirect: '/' }
]

const router = createRouter({
  history: createWebHashHistory(),
  routes
})

router.onError((err, to) => {
  if (err.name === 'ChunkLoadError') loadNewVersion(to.fullPath)
})

export default router
