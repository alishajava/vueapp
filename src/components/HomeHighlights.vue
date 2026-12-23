<template>
  <div class="highlights">
    <a-card class="highlight-card" title="할 일 목록 TOP 3" size="small">
      <template #extra><router-link to="/todos" class="more-link">전체보기</router-link></template>
      <a-skeleton v-if="todosLoading" active :title="false" :paragraph="{ rows: 3 }" />
      <a-alert v-else-if="todosError" type="error" :message="describeError(todosError)" show-icon />
      <p v-else-if="todos.length === 0" class="empty">아직 할 일이 없어요.</p>
      <p v-else-if="topTodos.length === 0" class="empty">할 일을 모두 끝냈어요!</p>
      <ul v-else class="mini-list">
        <li v-for="todo in topTodos" :key="todo.id">
          <span class="dot"></span>
          <span class="mini-text">{{ todo.text }}</span>
          <span v-if="todo.dueDate" class="mini-due" :class="dueStatus(todo)">{{ shortDate(todo.dueDate) }} 마감</span>
        </li>
      </ul>
    </a-card>

    <a-card class="highlight-card" title="게시판 TOP 3" size="small">
      <template #extra><router-link to="/board" class="more-link">전체보기</router-link></template>
      <a-skeleton v-if="postsLoading" active :title="false" :paragraph="{ rows: 3 }" />
      <a-alert v-else-if="postsError" type="error" :message="describeError(postsError)" show-icon />
      <p v-else-if="topPosts.length === 0" class="empty">아직 게시글이 없어요.</p>
      <ul v-else class="mini-list">
        <li v-for="post in topPosts" :key="post.id">
          <router-link :to="`/board/${post.id}`" class="mini-text mini-link">{{ titleOf(post) }}</router-link>
          <span class="mini-author">{{ post.author }}</span>
        </li>
      </ul>
    </a-card>
  </div>
</template>

<script>
import { useMyTodos, usePosts } from '../live'
import { titleOf } from '../posts'
import { dueStatus, shortDate } from '../utils/due'
import { describeError } from '../utils/errors'
import { inOrder } from '../utils/order'

export default {
  name: 'HomeHighlights',
  setup() {
    const todos = useMyTodos()
    const posts = usePosts()
    return {
      describeError,
      dueStatus,
      shortDate,
      titleOf,
      todos: todos.data,
      todosLoading: todos.loading,
      todosError: todos.error,
      posts: posts.data,
      postsLoading: posts.loading,
      postsError: posts.error
    }
  },
  computed: {
    topTodos() {
      return inOrder(this.todos).filter(todo => !todo.done).slice(0, 3)
    },
    topPosts() {
      return inOrder(this.posts).slice(0, 3)
    }
  }
}
</script>

<style scoped>
.highlights {
  display: flex;
  flex-wrap: wrap;
  gap: 16px;
}

.highlight-card {
  flex: 1;
  min-width: min(300px, 100%);
}

.more-link {
  color: var(--link);
}

.empty {
  margin: 0;
  padding: 6px 0;
  color: var(--muted);
}

.mini-list {
  list-style: none;
  margin: -6px 0;
  padding: 0;
}

.mini-list li {
  display: flex;
  align-items: center;
  gap: 8px;
  border-bottom: 1px solid #f0f0f0;
}

.mini-list li:last-child {
  border-bottom: none;
}

.dot {
  flex-shrink: 0;
  width: 8px;
  height: 8px;
  border-radius: 50%;
  border: 1px solid #42b983;
}

.mini-text {
  flex: 1;
  padding: 6px 0;
  overflow: hidden;
  text-overflow: ellipsis;
  white-space: nowrap;
}

.mini-link {
  color: inherit;
}

.mini-link:hover {
  color: var(--link);
}

.mini-due,
.mini-author {
  flex-shrink: 0;
  max-width: 35%;
  overflow: hidden;
  font-size: 12px;
  text-overflow: ellipsis;
  white-space: nowrap;
  color: var(--muted);
}

.mini-due.overdue {
  color: var(--danger);
  font-weight: 600;
}

.mini-due.today {
  color: var(--warning);
  font-weight: 600;
}

@media (pointer: coarse) {
  .more-link {
    display: inline-block;
    margin: -8px 0;
    padding: 8px 0 8px 16px;
  }

  .mini-text {
    padding: 11px 0;
  }
}
</style>
