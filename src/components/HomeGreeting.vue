<template>
  <div class="greeting">
    <h2>{{ session.user.name }}님, 안녕하세요</h2>
    <p v-if="todos.length > 0">
      <template v-if="remaining === 0">할 일을 모두 끝냈어요!</template>
      <template v-else>남은 할 일 {{ remaining }}개</template>
      <span v-if="count('today') > 0" class="today"> · 오늘 마감 {{ count('today') }}개</span>
      <span v-if="count('overdue') > 0" class="overdue"> · 기한 지남 {{ count('overdue') }}개</span>
    </p>
  </div>
</template>

<script>
import { session } from '../session'
import { useMyTodos } from '../live'
import { dueStatus } from '../utils/due'

export default {
  name: 'HomeGreeting',
  setup() {
    return { session, todos: useMyTodos().data }
  },
  computed: {
    remaining() {
      return this.todos.filter(todo => !todo.done).length
    }
  },
  methods: {
    count(status) {
      return this.todos.filter(todo => dueStatus(todo) === status).length
    }
  }
}
</script>

<style scoped>
.greeting {
  display: flex;
  flex-wrap: wrap;
  align-items: baseline;
  gap: 0 16px;
  min-height: 32px;
  margin-bottom: 12px;
}

.greeting h2 {
  margin: 0;
  font-size: 20px;
  line-height: 32px;
}

.greeting p {
  margin: 0;
}

.today {
  color: var(--warning);
}

.overdue {
  color: var(--danger);
}
</style>
