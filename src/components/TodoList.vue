<template>
  <a-card class="todo-list" title="할 일 목록">
    <a-spin v-if="!session.ready" />

    <div v-else-if="!session.user" class="login-box">
      <p>Google 계정으로 로그인하면 할 일이 클라우드에 저장되고,<br>다른 기기에서도 똑같이 볼 수 있어요.</p>
      <a-button type="primary" @click="login">Google로 로그인</a-button>
    </div>

    <div v-else>
      <a-form layout="inline" class="todo-form" @submit.prevent="addTodo">
        <a-input
          v-model:value="newTodoText"
          placeholder="할 일을 입력하세요"
          aria-label="새 할 일"
          @press-enter="addTodo"
        />
        <a-date-picker
          v-model:value="newDueDate"
          value-format="YYYY-MM-DD"
          placeholder="마감일(선택)"
          aria-label="마감일"
          class="due-input"
        />
        <a-button type="primary" @click="addTodo">추가</a-button>
      </a-form>

      <a-alert v-if="errorText" type="error" :message="errorText" show-icon style="margin: 12px 0;" />

      <a-radio-group
        v-if="todos.length > 0"
        v-model:value="filter"
        button-style="solid"
        size="small"
        class="filter-bar"
      >
        <a-radio-button value="all">전체 {{ todos.length }}</a-radio-button>
        <a-radio-button value="active">미완료 {{ remainingCount }}</a-radio-button>
        <a-radio-button value="done">완료 {{ doneCount }}</a-radio-button>
        <a-radio-button value="overdue">기한 지남 {{ overdueCount }}</a-radio-button>
      </a-radio-group>

      <a-spin v-if="loading" />
      <a-empty v-else-if="todos.length === 0 && !loadError" description="아직 할 일이 없어요." />
      <a-empty v-else-if="visibleTodos.length === 0 && todos.length > 0" description="조건에 맞는 할 일이 없어요." />

      <draggable
        v-else
        v-model="visibleTodos"
        item-key="id"
        ghost-class="drag-ghost"
        class="items"
        :class="{ filtered: filter !== 'all' }"
        :disabled="filter !== 'all'"
        :delay="250"
        :delay-on-touch-only="true"
        :touch-start-threshold="8"
      >
        <template #item="{ element: todo }">
          <div class="item" :class="{ done: todo.done }">
            <a-checkbox class="todo-check" :checked="todo.done" @change="toggleDone(todo)">
              <span :class="{ done: todo.done }">{{ todo.text }}</span>
            </a-checkbox>
            <span v-if="dueStatus(todo) === 'overdue'" class="due-tag overdue">기한 지남</span>
            <span v-else-if="dueStatus(todo) === 'today'" class="due-tag today">오늘 마감</span>
            <a-date-picker
              class="due-picker"
              :class="dueStatus(todo)"
              size="small"
              value-format="YYYY-MM-DD"
              placeholder="마감일"
              aria-label="마감일"
              :value="todo.dueDate || null"
              @change="(value) => setDueDate(todo, value)"
            />
            <a-button type="text" danger size="small" class="remove-btn" @click="removeTodo(todo)" aria-label="삭제">✕</a-button>
          </div>
        </template>
      </draggable>

      <p v-if="todos.length > 0" class="summary">
        {{ remainingCount }}개 남음 / 총 {{ todos.length }}개<template v-if="overdueCount > 0"> · <span class="overdue-count">기한 지난 {{ overdueCount }}개</span></template> · <template v-if="filter === 'all'">드래그해서 순서를 바꿀 수 있어요</template><template v-else>순서 변경은 '전체'에서 할 수 있어요</template>
      </p>
    </div>
  </a-card>
</template>

<script>
import draggable from 'vuedraggable'
import {
  db,
  collection,
  addDoc,
  updateDoc,
  deleteDoc,
  doc,
  serverTimestamp
} from '../firebase'
import { session, login } from '../session'
import { useMyTodos } from '../live'
import { useSave } from '../save'
import { dueStatus } from '../utils/due'
import { describeError } from '../utils/errors'
import { inOrder, saveOrder, topPosition } from '../utils/order'

export default {
  name: 'TodoList',
  components: { draggable },
  setup() {
    const { data: todos, loading, error: loadError } = useMyTodos()
    return { session, login, dueStatus, todos, loading, loadError, ...useSave() }
  },
  data() {
    return {
      newTodoText: '',
      newDueDate: null,
      filter: 'all'
    }
  },
  computed: {
    errorText() {
      const err = this.saveError || this.loadError
      return err ? describeError(err) : ''
    },
    remainingCount() {
      return this.todos.filter(todo => !todo.done).length
    },
    doneCount() {
      return this.todos.filter(todo => todo.done).length
    },
    overdueCount() {
      return this.todos.filter(todo => dueStatus(todo) === 'overdue').length
    },
    visibleTodos: {
      get() {
        return inOrder(this.todos).filter(todo => this.matchesFilter(todo))
      },
      set(newList) {
        // Dragging is disabled outside the "all" view, so a reorder always carries the full list.
        this.save(saveOrder('todos', newList))
        this.todos = newList.map((todo, index) => ({ ...todo, order: index }))
      }
    }
  },
  methods: {
    matchesFilter(todo) {
      if (this.filter === 'active') return !todo.done
      if (this.filter === 'done') return !!todo.done
      if (this.filter === 'overdue') return dueStatus(todo) === 'overdue'
      return true
    },
    async addTodo() {
      const text = this.newTodoText.trim()
      if (!text) return
      const dueDate = this.newDueDate || null
      // A new todo that the current tab would hide (e.g. "완료") would look like it vanished.
      if (!this.matchesFilter({ done: false, dueDate })) this.filter = 'all'
      this.newTodoText = ''
      this.newDueDate = null
      const saved = await this.save(addDoc(collection(db, 'todos'), {
        uid: session.user.uid,
        text,
        done: false,
        dueDate,
        order: topPosition(this.todos),
        createdAt: serverTimestamp()
      }))
      // Give the text back so a failed save doesn't lose what was typed.
      if (!saved && !this.newTodoText) {
        this.newTodoText = text
        this.newDueDate = dueDate
      }
    },
    toggleDone(todo) {
      this.save(updateDoc(doc(db, 'todos', todo.id), { done: !todo.done }))
    },
    setDueDate(todo, value) {
      this.save(updateDoc(doc(db, 'todos', todo.id), { dueDate: value || null }))
    },
    removeTodo(todo) {
      this.save(deleteDoc(doc(db, 'todos', todo.id)))
    }
  }
}
</script>

<style scoped>
.todo-list {
  max-width: 900px;
  margin: 40px auto 0;
  text-align: left;
}

.login-box {
  text-align: center;
}

.todo-form {
  display: flex;
  gap: 8px;
  margin-bottom: 8px;
}

.todo-form :deep(.ant-input) {
  flex: 1;
}

.filter-bar {
  display: flex;
  flex-wrap: wrap;
  margin: 4px 0 8px;
}

.items {
  display: flex;
  flex-direction: column;
}

.items.filtered .item {
  cursor: default;
}

.item {
  display: flex;
  align-items: center;
  gap: 8px;
  padding: 10px 0;
  border-bottom: 1px solid #eee;
  background: #fff;
  cursor: grab;
}

.drag-ghost {
  opacity: 0.4;
  background: #f5f5f5;
}

.due-input {
  width: 150px;
}

.due-picker {
  width: 130px;
  margin-left: auto;
}

.due-picker.overdue :deep(input) {
  color: #c0392b;
}

.due-picker.today :deep(input) {
  color: #d46b08;
}

.due-tag {
  margin-left: auto;
  padding: 0 8px;
  border-radius: 10px;
  font-size: 12px;
  line-height: 20px;
}

.due-tag + .due-picker {
  margin-left: 0;
}

.due-tag.overdue {
  background: #fdecea;
  color: #c0392b;
}

.due-tag.today {
  background: #fff3e0;
  color: #d46b08;
}

.overdue-count {
  color: #c0392b;
}

@media (max-width: 575px) {
  .todo-form {
    flex-wrap: wrap;
  }

  .todo-form :deep(.ant-input) {
    flex: 1 1 100%;
  }

  .due-input {
    flex: 1 1 0;
    width: auto;
    min-width: 0;
  }

  .item {
    flex-wrap: wrap;
    row-gap: 2px;
  }

  .todo-check {
    flex: 1 1 100%;
  }

  .due-tag,
  .due-picker {
    margin-left: 24px;
  }

  .remove-btn {
    margin-left: auto;
  }
}

.done {
  text-decoration: line-through;
  color: #aaa;
}

.summary {
  margin-top: 12px;
  font-size: 13px;
  color: #888;
}
</style>
