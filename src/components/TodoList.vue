<template>
  <a-card class="todo-list">
    <div class="todo-form">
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
        :input-read-only="viewport.touch"
      />
      <a-button type="primary" @click="addTodo">추가</a-button>
    </div>

    <a-alert v-if="errorText" type="error" :message="errorText" show-icon class="error" />

    <a-radio-group
      v-if="todos.length > 0"
      v-model:value="filter"
      button-style="solid"
      :size="viewport.touch ? 'large' : 'small'"
      class="filter-bar"
    >
      <a-radio-button value="all">전체 {{ todos.length }}</a-radio-button>
      <a-radio-button value="active">미완료 {{ countOf('active') }}</a-radio-button>
      <a-radio-button value="done">완료 {{ countOf('done') }}</a-radio-button>
      <a-radio-button value="overdue">기한 지남 {{ countOf('overdue') }}</a-radio-button>
    </a-radio-group>

    <a-skeleton v-if="loading" active />
    <a-empty v-else-if="todos.length === 0 && !loadError" description="아직 할 일이 없어요." />
    <a-empty v-else-if="visibleTodos.length === 0 && todos.length > 0" description="조건에 맞는 할 일이 없어요." />

    <draggable
      v-else
      v-model="visibleTodos"
      item-key="id"
      ghost-class="drag-ghost"
      class="items"
      :class="{ sortable: canDrag }"
      :disabled="!canDrag"
      :delay="250"
      :delay-on-touch-only="true"
      :touch-start-threshold="8"
    >
      <template #item="{ element: todo }">
        <div class="item">
          <a-input
            v-if="editingId === todo.id"
            ref="editInput"
            v-model:value="editText"
            class="edit-input"
            aria-label="할 일 고치기"
            @press-enter="saveEdit(todo)"
            @keydown.esc="editingId = null"
            @blur="saveEdit(todo)"
          />
          <a-checkbox v-else class="todo-check" :checked="todo.done" @change="toggleDone(todo)">
            <span class="todo-text" :class="{ done: todo.done }">{{ todo.text }}</span>
          </a-checkbox>
          <div class="due">
            <span v-if="dueStatus(todo) === 'overdue'" class="due-tag overdue">기한 지남</span>
            <span v-else-if="dueStatus(todo) === 'today'" class="due-tag today">오늘 마감</span>
            <a-date-picker
              class="due-picker"
              :class="dueStatus(todo)"
              :bordered="false"
              :size="viewport.touch ? 'middle' : 'small'"
              :input-read-only="viewport.touch"
              value-format="YYYY-MM-DD"
              placeholder="마감일"
              aria-label="마감일"
              :value="todo.dueDate || null"
              @change="(value) => setDueDate(todo, value)"
            />
          </div>
          <a-button type="text" size="small" class="edit-btn" aria-label="수정" @click="startEdit(todo)"><EditOutlined /></a-button>
          <a-button type="text" size="small" class="remove-btn" aria-label="삭제" @click="removeTodo(todo)"><CloseOutlined /></a-button>
        </div>
      </template>
    </draggable>

    <p v-if="todos.length > 0" class="hint">{{ dragHint }}</p>
  </a-card>
</template>

<script>
import { h } from 'vue'
import draggable from 'vuedraggable'
import { Button, DatePicker, message } from 'ant-design-vue'
import { CloseOutlined, EditOutlined } from '@ant-design/icons-vue'
import {
  db,
  collection,
  addDoc,
  setDoc,
  updateDoc,
  deleteDoc,
  doc,
  serverTimestamp
} from '../firebase'
import { session } from '../session'
import { useMyTodos } from '../live'
import { useSave } from '../save'
import { viewport } from '../viewport'
import { dueStatus } from '../utils/due'
import { describeError } from '../utils/errors'
import { inOrder, saveOrder, topPosition } from '../utils/order'

const FILTERS = {
  all: () => true,
  active: (todo) => !todo.done,
  done: (todo) => !!todo.done,
  overdue: (todo) => dueStatus(todo) === 'overdue'
}

export default {
  name: 'TodoList',
  // The date picker is big and only used here, so it is not registered for the whole app in main.js.
  components: { ADatePicker: DatePicker, draggable, CloseOutlined, EditOutlined },
  setup() {
    const { data: todos, loading, error: loadError } = useMyTodos()
    return { viewport, dueStatus, todos, loading, loadError, ...useSave() }
  },
  data() {
    return {
      newTodoText: '',
      newDueDate: null,
      filter: 'all',
      editingId: null,
      editText: ''
    }
  },
  computed: {
    errorText() {
      const err = this.saveError || this.loadError
      return err ? describeError(err) : ''
    },
    // Only the full list can be reordered, and not while a text field is open in it.
    canDrag() {
      return this.filter === 'all' && this.editingId === null
    },
    dragHint() {
      if (this.filter !== 'all') return "순서 변경은 '전체'에서 할 수 있어요."
      return this.viewport.touch ? '꾹 눌러서 끌면 순서를 바꿀 수 있어요.' : '드래그해서 순서를 바꿀 수 있어요.'
    },
    visibleTodos: {
      get() {
        return inOrder(this.todos).filter(FILTERS[this.filter])
      },
      set(newList) {
        this.save(saveOrder('todos', newList))
        this.todos = newList.map((todo, index) => ({ ...todo, order: index }))
      }
    }
  },
  methods: {
    countOf(filter) {
      return this.todos.filter(FILTERS[filter]).length
    },
    async addTodo() {
      const text = this.newTodoText.trim()
      if (!text) return
      const dueDate = this.newDueDate || null
      // A new todo that the current tab would hide (e.g. "완료") would look like it vanished.
      if (!FILTERS[this.filter]({ done: false, dueDate })) this.filter = 'all'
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
    async startEdit(todo) {
      this.editingId = todo.id
      this.editText = todo.text
      await this.$nextTick()
      this.$refs.editInput.focus()
    },
    // Runs for Enter and for leaving the field; closing it after Enter or Esc also makes it lose the focus.
    saveEdit(todo) {
      if (this.editingId !== todo.id) return
      this.editingId = null
      const text = this.editText.trim()
      if (text && text !== todo.text) this.save(updateDoc(doc(db, 'todos', todo.id), { text }))
    },
    async removeTodo({ id, ...todo }) {
      const restore = () => {
        close()
        this.save(setDoc(doc(db, 'todos', id), { ...todo, createdAt: todo.createdAt || serverTimestamp() }))
      }
      const close = message.success({
        key: 'todo-removed',
        content: () => ['할 일을 삭제했어요.', h(Button, { type: 'link', size: 'small', onClick: restore }, () => '되돌리기')],
        duration: 6
      })
      if (!await this.save(deleteDoc(doc(db, 'todos', id)))) close()
    }
  }
}
</script>

<style scoped>
.todo-list {
  max-width: 900px;
  margin: 0 auto;
}

.todo-form {
  display: flex;
  gap: 8px;
  margin-bottom: 12px;
}

.due-input {
  flex-shrink: 0;
  width: 150px;
}

.error {
  margin-bottom: 12px;
}

.filter-bar {
  display: flex;
  margin-bottom: 8px;
}

.item {
  display: flex;
  align-items: center;
  gap: 4px;
  padding: 9px 0;
  border-bottom: 1px solid #eee;
  background: #fff;
}

.sortable .item {
  cursor: grab;
}

.drag-ghost {
  opacity: 0.4;
  background: #f5f5f5;
}

.todo-check {
  min-width: 0;
}

.todo-text.done {
  color: var(--done);
  text-decoration: line-through;
}

.edit-input {
  flex: 1;
  margin: -4px 0;
}

.due {
  display: flex;
  flex-shrink: 0;
  align-items: center;
  margin-left: auto;
}

.due-picker {
  width: 124px;
}

.due-picker.overdue :deep(input) {
  color: var(--danger);
}

.due-picker.today :deep(input) {
  color: var(--warning);
}

.due-tag {
  padding: 0 8px;
  border-radius: 10px;
  font-size: 12px;
  line-height: 20px;
  white-space: nowrap;
}

.due-tag.overdue {
  background: #fdecea;
  color: var(--danger);
}

.due-tag.today {
  background: #fff3e0;
  color: var(--warning);
}

.edit-btn,
.remove-btn {
  flex-shrink: 0;
  color: var(--muted);
}

.remove-btn:hover {
  color: var(--danger);
}

.hint {
  margin: 12px 0 0;
  font-size: 13px;
  color: var(--muted);
}

@media (max-width: 640px) {
  .todo-form {
    flex-wrap: wrap;
  }

  .todo-form > .ant-input {
    flex: 1 1 100%;
  }

  .due-input {
    flex: 1;
  }

  .filter-bar > * {
    flex: 1 1 auto;
    padding: 0 4px;
    font-size: 14px;
    text-align: center;
    white-space: nowrap;
  }

  /* The text with its due date below it, and both buttons beside them. */
  .item {
    display: grid;
    grid-template-columns: minmax(0, 1fr) auto auto;
    gap: 0;
    padding: 6px 0;
  }

  .edit-input {
    margin: 2px 0;
  }

  .due {
    flex-wrap: wrap;
    grid-row: 2;
    margin: 0 0 0 13px;
  }

  .due-tag {
    order: 1;
  }

  .edit-btn,
  .remove-btn {
    grid-row: 1 / 3;
  }
}

/* Fingers need bigger targets, and holding a row to drag it must not select its text. */
@media (pointer: coarse) {
  .item {
    -webkit-touch-callout: none;
    -webkit-user-select: none;
    user-select: none;
  }

  .todo-form > * {
    min-height: 44px;
  }

  .todo-check {
    padding: 7px 0;
  }

  .due-picker {
    width: 132px;
    min-height: 36px;
  }

  .edit-btn,
  .remove-btn {
    width: 44px;
    height: 100%;
    min-height: 44px;
  }
}
</style>
