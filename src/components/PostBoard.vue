<template>
  <a-card class="board">
    <div class="post-form">
      <a-input v-model:value="newTitle" class="form-title" placeholder="제목" aria-label="제목" :maxlength="MAX_TITLE" @press-enter="addPost" />
      <a-textarea
        v-model:value="newContent"
        class="form-content"
        :placeholder="viewport.touch ? '내용' : '내용 (줄바꿈은 Enter, 등록은 Ctrl+Enter)'"
        aria-label="내용"
        :maxlength="MAX_CONTENT"
        :auto-size="{ minRows: 2, maxRows: 8 }"
        @keydown="(event) => isSubmitKey(event) && addPost()"
      />
      <a-button type="primary" class="form-submit" @click="addPost">등록</a-button>
    </div>

    <a-alert v-if="errorText" type="error" :message="errorText" show-icon class="error" />

    <template v-if="!loadError">
      <PostList v-if="viewport.phone || viewport.touch" :posts="sortedPosts" :loading="loading" @like="like" @reorder="reorder" />
      <PostGrid v-else :posts="sortedPosts" :loading="loading" @change="change" @like="like" @remove="confirmDelete" @reorder="reorder" />
    </template>
  </a-card>
</template>

<script>
import { defineAsyncComponent, h } from 'vue'
import { Modal, Skeleton } from 'ant-design-vue'
import PostList from './PostList.vue'
import { db, collection, addDoc, updateDoc, deleteDoc, doc, serverTimestamp } from '../firebase'
import { session } from '../session'
import { usePosts } from '../live'
import { useSave } from '../save'
import { MAX_CONTENT, MAX_TITLE, titleOf, toggleLike } from '../posts'
import { viewport } from '../viewport'
import { describeError } from '../utils/errors'
import { isSubmitKey } from '../utils/keys'
import { loadNewVersion } from '../utils/newVersion'
import { inOrder, saveOrder, topPosition } from '../utils/order'

// The table is by far the biggest part of the app, so phones don't download it.
const PostGrid = defineAsyncComponent({
  loader: () => import(/* webpackChunkName: "grid" */ './PostGrid.vue'),
  loadingComponent: () => h(Skeleton, { active: true }),
  onError(err, retry, fail) {
    if (err.name === 'ChunkLoadError') loadNewVersion(window.location.hash.slice(1))
    fail()
  }
})

export default {
  name: 'PostBoard',
  components: { PostGrid, PostList },
  setup() {
    const { data: posts, loading, error: loadError } = usePosts()
    return { viewport, MAX_TITLE, MAX_CONTENT, isSubmitKey, posts, loading, loadError, ...useSave() }
  },
  data() {
    return { newTitle: '', newContent: '' }
  },
  computed: {
    errorText() {
      const err = this.saveError || this.loadError
      return err ? describeError(err) : ''
    },
    sortedPosts() {
      return inOrder(this.posts)
    }
  },
  methods: {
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
    change(post, field) {
      this.save(updateDoc(doc(db, 'posts', post.id), { [field]: post[field] }))
    },
    like(post) {
      this.save(toggleLike(post))
    },
    confirmDelete(post) {
      Modal.confirm({
        title: '이 글을 삭제할까요?',
        content: `"${titleOf(post)}" 글이 삭제되고 되돌릴 수 없어요.`,
        okText: '삭제',
        okType: 'danger',
        cancelText: '취소',
        onOk: () => { this.save(deleteDoc(doc(db, 'posts', post.id))) }
      })
    },
    reorder(posts) {
      this.save(saveOrder('posts', posts))
      this.posts = posts.map((post, index) => ({ ...post, order: index }))
    }
  }
}
</script>

<style scoped>
.board {
  max-width: 1200px;
  margin: 0 auto;
}

.post-form {
  display: grid;
  grid-template-columns: 1fr auto;
  align-items: end;
  gap: 8px;
  margin-bottom: 12px;
}

.form-title {
  grid-column: 1 / 3;
}

.error {
  margin-bottom: 12px;
}

@media (pointer: coarse) {
  .form-title,
  .form-submit {
    min-height: 44px;
  }
}
</style>
