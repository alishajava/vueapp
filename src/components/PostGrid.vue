<template>
  <div>
    <ag-grid-vue
      class="grid"
      :theme="theme"
      :rowData="posts"
      :getRowId="({ data }) => data.id"
      :loading="loading"
      :columnDefs="columnDefs"
      :defaultColDef="defaultColDef"
      :localeText="localeText"
      :rowDragManaged="true"
      :rowDragEntireRow="true"
      :stopEditingWhenCellsLoseFocus="true"
      @cell-value-changed="({ data, colDef }) => $emit('change', data, colDef.field)"
      @cell-clicked="onCellClicked"
      @row-drag-end="onRowDragEnd"
    />
    <p class="hint">행을 드래그하면 순서가 바뀌어요. 내가 쓴 글은 제목이나 내용을 더블클릭해서 바로 고칠 수 있어요.</p>
  </div>
</template>

<script>
import { AgGridVue } from 'ag-grid-vue3'
import { ModuleRegistry, AllCommunityModule, themeQuartz } from 'ag-grid-community'
import { message } from 'ant-design-vue'
import { session } from '../session'
import { isLiked, likesOf, MAX_CONTENT } from '../posts'
import { viewport } from '../viewport'
import { timeText } from '../utils/time'

ModuleRegistry.registerModules([AllCommunityModule])

const LOCALE_KO = {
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

const isOwn = ({ data }) => !!session.user && data.uid === session.user.uid

// Saves nothing for an unchanged text or a blank title, so the cell goes back to what it was.
function setText(field, { required = false } = {}) {
  return ({ data, newValue }) => {
    const text = (newValue || '').trim()
    if (text === data[field] || (required && !text)) return false
    data[field] = text
    return true
  }
}

// The board as a table, for a mouse and a wide screen. PostList.vue is the version for phones.
export default {
  name: 'PostGrid',
  components: { AgGridVue },
  props: {
    posts: { type: Array, required: true },
    loading: Boolean
  },
  emits: ['change', 'like', 'remove', 'reorder'],
  data() {
    return {
      theme: themeQuartz,
      defaultColDef: { resizable: true, sortable: true, filter: true },
      localeText: LOCALE_KO
    }
  },
  computed: {
    columnDefs() {
      return [
        { field: 'title', headerName: '제목', flex: 3, minWidth: 140, editable: isOwn, valueSetter: setText('title', { required: true }) },
        {
          field: 'content',
          headerName: '내용',
          flex: 4,
          hide: viewport.compact,
          editable: isOwn,
          valueSetter: setText('content'),
          cellEditor: 'agLargeTextCellEditor',
          cellEditorPopup: true,
          cellEditorParams: { rows: 6, cols: 50, maxLength: MAX_CONTENT }
        },
        { field: 'author', headerName: '작성자', width: 100 },
        {
          // Real Date values so sorting and filtering go by time, not by the formatted text.
          colId: 'createdAt',
          headerName: '작성일',
          width: 196,
          filter: 'agDateColumnFilter',
          valueGetter: ({ data }) => data.createdAt,
          valueFormatter: ({ value }) => timeText(value)
        },
        {
          colId: 'likes',
          headerName: '추천',
          width: 100,
          filter: false,
          valueGetter: ({ data }) => likesOf(data).length,
          cellRenderer: ({ data, value }) => (
            `<button type="button" class="grid-like-btn${isLiked(data) ? ' liked' : ''}">추천 ${value}</button>`
          )
        },
        {
          colId: 'actions',
          headerName: '',
          width: 116,
          sortable: false,
          filter: false,
          resizable: false,
          cellRenderer: (params) => (
            '<button type="button" class="grid-view-btn">보기</button>' +
            (isOwn(params) ? '<button type="button" class="grid-delete-btn">삭제</button>' : '')
          )
        }
      ]
    }
  },
  methods: {
    onCellClicked({ data, event }) {
      const button = event.target.classList
      if (button.contains('grid-like-btn')) this.$emit('like', data)
      if (button.contains('grid-view-btn')) this.$router.push(`/board/${data.id}`)
      if (button.contains('grid-delete-btn')) this.$emit('remove', data)
    },
    onRowDragEnd({ api }) {
      // While the grid is sorted or filtered the rows on screen are not the board order
      // (or not all of it), so saving them would overwrite everyone's order.
      if (api.isAnyFilterPresent() || api.getColumnState().some(col => col.sort)) {
        message.info('정렬이나 필터를 끄면 순서를 바꿀 수 있어요.')
        return
      }
      const rows = []
      api.forEachNodeAfterFilterAndSort(node => rows.push(node.data))
      this.$emit('reorder', rows)
    }
  }
}
</script>

<style scoped>
/* Fills the window, so there is no second scrollbar beside the one of the table. */
.grid {
  width: 100%;
  height: max(400px, calc(100vh - 292px));
}

.hint {
  margin: 12px 0 0;
  font-size: 13px;
  color: var(--muted);
}

.grid :deep(button[class^="grid-"]) {
  border: none;
  background: none;
  cursor: pointer;
  font-size: 13px;
}

.grid :deep(.grid-view-btn) {
  color: var(--link);
}

.grid :deep(.grid-delete-btn) {
  color: var(--danger);
}

.grid :deep(.grid-like-btn) {
  padding: 0 10px;
  border: 1px solid #d9d9d9;
  border-radius: 12px;
  background: #fff;
  color: #555;
  line-height: 20px;
}

.grid :deep(.grid-like-btn.liked) {
  border-color: var(--link);
  background: var(--link);
  color: #fff;
}
</style>
