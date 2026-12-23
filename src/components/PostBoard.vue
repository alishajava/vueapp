<template>
  <a-card class="board" title="게시판">
    <a-spin v-if="!session.ready" />
    <a-empty v-else-if="!session.user" description="게시판은 로그인 후 이용할 수 있어요." />

    <template v-else>
      <div class="post-form">
        <a-input v-model:value="newTitle" placeholder="제목" aria-label="제목" @press-enter="addPost" />
        <a-textarea
          v-model:value="newContent"
          placeholder="내용 (줄바꿈은 Enter, 등록은 Ctrl+Enter)"
          aria-label="내용"
          :auto-size="{ minRows: 2, maxRows: 8 }"
          @keydown.enter="addPostByKey"
        />
        <div class="post-form-actions">
          <a-button type="primary" @click="addPost">등록</a-button>
        </div>
      </div>

      <a-alert v-if="errorText" type="error" :message="errorText" show-icon style="margin: 12px 0;" />

      <div class="grid-wrap">
        <ag-grid-vue
          :style="isNarrow ? 'width: 100%;' : 'width: 100%; height: 520px;'"
          :domLayout="isNarrow ? 'autoHeight' : 'normal'"
          :theme="gridTheme"
          :rowData="sortedPosts"
          :getRowId="({ data }) => data.id"
          :loading="loading"
          :columnDefs="columnDefs"
          :defaultColDef="defaultColDef"
          :localeText="localeText"
          :rowDragManaged="true"
          :rowDragEntireRow="!isTouch"
          :stopEditingWhenCellsLoseFocus="true"
          @cell-value-changed="onCellValueChanged"
          @cell-clicked="onCellClicked"
          @row-drag-end="onRowDragEnd"
        />
      </div>
      <p v-if="isNarrow" class="hint">'보기'를 누르면 글 전체와 댓글을 볼 수 있어요.<template v-if="isTouch"> 제목 앞의 점 모양 손잡이를 끌면 순서를 바꿀 수 있어요.</template></p>
      <p v-else class="hint">{{ isTouch ? '제목 앞의 점 모양 손잡이를 끌면 순서를 바꿀 수 있어요.' : '행을 드래그하면 순서를 바꿀 수 있어요.' }} '보기'를 누르면 글 상세보기로 이동해요. '추천'을 누르면 글을 추천하고, 다시 누르면 취소돼요. 제목/내용 칸을 더블클릭하면 본인 글은 바로 수정할 수 있어요(내용 칸은 Shift+Enter로 줄바꿈, Enter로 저장). 다른 사람 글은 읽기만 가능합니다.</p>
    </template>
  </a-card>
</template>

<script>
import { AgGridVue } from 'ag-grid-vue3'
import { ModuleRegistry, AllCommunityModule, themeQuartz } from 'ag-grid-community'
import { Modal } from 'ant-design-vue'
import { db, collection, addDoc, updateDoc, deleteDoc, doc, serverTimestamp } from '../firebase'
import { session } from '../session'
import { usePosts } from '../live'
import { useSave } from '../save'
import { isLiked, likesOf, toggleLike } from '../posts'
import { describeError } from '../utils/errors'
import { inOrder, saveOrder, topPosition } from '../utils/order'
import { timeText } from '../utils/time'

ModuleRegistry.registerModules([AllCommunityModule])

const GRID_LOCALE_KO = {
  noRowsToShow: '아직 게시글이 없어요',
  loadingOoo: '불러오는 중...',
  filterOoo: '검색어...',
  contains: '포함',
  notContains: '포함하지 않음',
  equals: '같음',
  notEqual: '같지 않음',
  startsWith: '시작 글자',
  endsWith: '끝 글자',
  blank: '비어 있음',
  notBlank: '비어 있지 않음',
  andCondition: '그리고',
  orCondition: '또는',
  lessThan: '보다 작음',
  greaterThan: '보다 큼',
  inRange: '사이',
  before: '이전',
  after: '이후',
  resetFilter: '초기화',
  applyFilter: '적용'
}

// Saves nothing for an unchanged text or a blank title, so the cell goes back to what it was.
function setText(field, { required = false } = {}) {
  return ({ data, newValue }) => {
    const text = (newValue || '').trim()
    if (text === data[field] || (required && !text)) return false
    data[field] = text
    return true
  }
}

export default {
  name: 'PostBoard',
  components: { AgGridVue },
  setup() {
    const { data: posts, loading, error: loadError } = usePosts()
    return { session, posts, loading, loadError, ...useSave() }
  },
  data() {
    return {
      newTitle: '',
      newContent: '',
      gridTheme: themeQuartz,
      defaultColDef: { resizable: true, sortable: true, filter: true },
      localeText: GRID_LOCALE_KO,
      isNarrow: false,
      isTouch: false
    }
  },
  computed: {
    errorText() {
      const err = this.saveError || this.loadError
      return err ? describeError(err) : ''
    },
    sortedPosts() {
      return inOrder(this.posts)
    },
    columnDefs() {
      const isOwn = (params) => !!session.user && params.data.uid === session.user.uid
      const titleCol = {
        field: 'title',
        headerName: '제목',
        editable: isOwn,
        valueSetter: setText('title', { required: true }),
        // On touch screens only a handle starts a row drag, so swiping the list scrolls it instead.
        rowDrag: this.isTouch
      }
      const likesCol = {
        headerName: '추천',
        colId: 'likes',
        editable: false,
        filter: false,
        valueGetter: (params) => likesOf(params.data).length,
        cellRenderer: (params) => (
          `<button type="button" class="grid-like-btn${isLiked(params.data) ? ' liked' : ''}">추천 ${params.value}</button>`
        )
      }
      const actionsCol = {
        headerName: '',
        colId: 'actions',
        editable: false,
        cellRenderer: (params) => {
          const viewBtn = '<button type="button" class="grid-view-btn">보기</button>'
          if (!isOwn(params)) return viewBtn
          return viewBtn + '<button type="button" class="grid-delete-btn">삭제</button>'
        }
      }
      if (this.isNarrow) {
        // Phone width: keep title + 추천 + 보기/삭제; the rest is on the detail page.
        return [
          { ...titleCol, flex: 1, minWidth: 120 },
          { ...likesCol, width: 92 },
          { ...actionsCol, width: 128 }
        ]
      }
      return [
        { ...titleCol, flex: 3 },
        {
          field: 'content',
          headerName: '내용',
          editable: isOwn,
          valueSetter: setText('content'),
          flex: 4,
          cellEditor: 'agLargeTextCellEditor',
          cellEditorPopup: true,
          cellEditorParams: { rows: 6, cols: 50, maxLength: 5000 }
        },
        { field: 'author', headerName: '작성자', editable: false, width: 90 },
        {
          // Real Date values so sorting and filtering go by time, not by the formatted text.
          colId: 'createdAt',
          headerName: '작성일',
          editable: false,
          width: 190,
          filter: 'agDateColumnFilter',
          valueGetter: (params) => params.data.createdAt,
          valueFormatter: (params) => timeText(params.value)
        },
        { ...likesCol, width: 100 },
        { ...actionsCol, width: 120 }
      ]
    }
  },
  mounted() {
    this.mqNarrow = window.matchMedia('(max-width: 640px)')
    this.mqTouch = window.matchMedia('(pointer: coarse)')
    this.onMediaChange = () => {
      this.isNarrow = this.mqNarrow.matches
      this.isTouch = this.mqTouch.matches
    }
    this.onMediaChange()
    this.mqNarrow.addEventListener('change', this.onMediaChange)
    this.mqTouch.addEventListener('change', this.onMediaChange)
  },
  beforeUnmount() {
    this.mqNarrow.removeEventListener('change', this.onMediaChange)
    this.mqTouch.removeEventListener('change', this.onMediaChange)
  },
  methods: {
    addPostByKey(event) {
      if (!event.ctrlKey && !event.metaKey) return
      event.preventDefault()
      // While a Hangul syllable is still being composed the browser sends this key twice; wait for the second.
      if (!event.isComposing) this.addPost()
    },
    async addPost() {
      const title = this.newTitle.trim()
      const content = this.newContent.trim()
      if (!title) return
      // Emptied right away, so a double click or a second Enter can't post the same thing twice.
      this.newTitle = ''
      this.newContent = ''
      const saved = await this.save(addDoc(collection(db, 'posts'), {
        uid: session.user.uid,
        author: session.user.name,
        title,
        content,
        order: topPosition(this.posts),
        createdAt: serverTimestamp()
      }))
      if (!saved && !this.newTitle && !this.newContent) {
        this.newTitle = title
        this.newContent = content
      }
    },
    onCellValueChanged({ data, colDef }) {
      this.save(updateDoc(doc(db, 'posts', data.id), { [colDef.field]: data[colDef.field] }))
    },
    onCellClicked({ data, event }) {
      const button = event.target.classList
      if (button.contains('grid-like-btn')) this.save(toggleLike(data))
      if (button.contains('grid-view-btn')) this.$router.push(`/board/${data.id}`)
      if (button.contains('grid-delete-btn')) this.confirmDelete(data)
    },
    confirmDelete(post) {
      Modal.confirm({
        title: '이 글을 삭제할까요?',
        content: `"${post.title}" 글이 삭제되고 되돌릴 수 없어요.`,
        okText: '삭제',
        okType: 'danger',
        cancelText: '취소',
        onOk: () => { this.save(deleteDoc(doc(db, 'posts', post.id))) }
      })
    },
    onRowDragEnd({ api }) {
      // While the grid is sorted or filtered the rows on screen are not the board order
      // (or not all of it), so saving them would overwrite everyone's order.
      if (api.isAnyFilterPresent() || api.getColumnState().some(col => col.sort)) return
      const rows = []
      api.forEachNodeAfterFilterAndSort(node => rows.push(node.data))
      this.save(saveOrder('posts', rows))
    }
  }
}
</script>

<style scoped>
.board {
  max-width: 1100px;
  margin: 40px auto 0;
  text-align: left;
}

.hint {
  color: #888;
  font-size: 13px;
}

.post-form {
  display: flex;
  flex-direction: column;
  gap: 8px;
  margin-bottom: 12px;
}

.post-form-actions {
  text-align: right;
}

.grid-wrap :deep(.grid-delete-btn) {
  border: none;
  background: none;
  color: #c0392b;
  cursor: pointer;
  font-size: 13px;
}

.grid-wrap :deep(.grid-like-btn) {
  border: 1px solid #d9d9d9;
  border-radius: 12px;
  background: #fff;
  color: #555;
  cursor: pointer;
  font-size: 12px;
  line-height: 20px;
  padding: 0 10px;
}

.grid-wrap :deep(.grid-like-btn.liked) {
  border-color: #1677ff;
  background: #1677ff;
  color: #fff;
}

.grid-wrap :deep(.grid-view-btn) {
  border: none;
  background: none;
  color: #1677ff;
  cursor: pointer;
  font-size: 13px;
  margin-right: 8px;
}
</style>
