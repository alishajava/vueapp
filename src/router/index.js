import { createRouter, createWebHashHistory } from 'vue-router'
import { loadNewVersion } from '../utils/newVersion'

// Each page is its own chunk, so e.g. the home page doesn't download the board's grid library.
const routes = [
  { path: '/', name: 'home', component: () => import(/* webpackChunkName: "home" */ '../views/HomeView.vue') },
  { path: '/todos', name: 'todos', component: () => import(/* webpackChunkName: "todos" */ '../views/TodoView.vue') },
  { path: '/board', name: 'board', component: () => import(/* webpackChunkName: "board" */ '../views/BoardView.vue') },
  { path: '/board/:id', name: 'post-detail', props: true, component: () => import(/* webpackChunkName: "post" */ '../views/PostDetailView.vue') },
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
