<template>
  <a-card class="post-detail">
    <router-link to="/board" class="back-link">← 목록으로</router-link>

    <a-skeleton v-if="loading" active />
    <a-alert v-else-if="loadError" type="error" :message="describeError(loadError)" show-icon />
    <a-empty v-else-if="!post" description="글을 찾을 수 없어요." />

    <template v-else>
      <a-alert v-if="saveError" type="error" :message="describeError(saveError)" show-icon class="error" />

      <template v-if="!editing">
        <h2 class="title">{{ titleOf(post) }}</h2>
        <div class="meta">{{ post.author }} · {{ timeText(post.createdAt) }}</div>
        <p class="post-content">{{ post.content }}</p>
        <div class="actions">
          <a-button :type="isLiked(post) ? 'primary' : 'default'" class="like-btn" @click="save(toggleLike(post))">추천 {{ likesOf(post).length }}</a-button>
          <template v-if="isOwn">
            <a-button @click="startEdit">수정</a-button>
            <a-popconfirm title="이 글을 삭제할까요? 되돌릴 수 없어요." ok-text="삭제" cancel-text="취소" @confirm="removePost">
              <a-button danger>삭제</a-button>
            </a-popconfirm>
          </template>
        </div>

        <section class="comments">
          <h3 class="comments-title">댓글 {{ sortedComments.length }}</h3>
          <a-alert v-if="commentError" type="error" :message="describeError(commentError)" show-icon class="error" />
          <a-skeleton v-if="commentsLoading" active :title="false" />
          <ul v-else-if="sortedComments.length > 0" class="comment-list">
            <li v-for="c in sortedComments" :key="c.id" class="comment">
              <div class="comment-head">
                <span class="comment-author">{{ c.author }}</span>
                <span class="comment-time">{{ timeText(c.createdAt) }}</span>
                <a-popconfirm
                  v-if="c.uid === session.user.uid"
                  title="이 댓글을 삭제할까요?"
                  ok-text="삭제"
                  cancel-text="취소"
                  placement="topRight"
                  @confirm="removeComment(c)"
                >
                  <a-button type="text" size="small" class="comment-delete">삭제</a-button>
                </a-popconfirm>
              </div>
              <p class="comment-text">{{ c.text }}</p>
            </li>
          </ul>
          <p v-else-if="!commentError" class="comment-empty">아직 댓글이 없어요. 첫 댓글을 남겨보세요.</p>
          <div class="comment-form">
            <a-textarea
              v-model:value="newComment"
              :placeholder="viewport.touch ? '댓글을 입력하세요' : '댓글을 입력하세요 (등록은 Ctrl+Enter)'"
              aria-label="댓글"
              :auto-size="{ minRows: 2, maxRows: 8 }"
              :maxlength="MAX_COMMENT"
              @keydown="(event) => isSubmitKey(event) && addComment()"
            />
            <a-button type="primary" @click="addComment">등록</a-button>
          </div>
        </section>
      </template>

      <template v-else>
        <a-input v-model:value="editTitle" placeholder="제목" aria-label="제목" :maxlength="MAX_TITLE" class="edit-title" />
        <a-textarea v-model:value="editContent" placeholder="내용" aria-label="내용" :maxlength="MAX_CONTENT" :auto-size="{ minRows: 8, maxRows: 24 }" class="edit-content" />
        <div class="actions">
          <a-button type="primary" :disabled="!editTitle.trim()" @click="saveEdit">저장</a-button>
          <a-button @click="editing = false">취소</a-button>
        </div>
      </template>
    </template>
  </a-card>
</template>

<script>
import { message } from 'ant-design-vue'
import {
  db,
  collection,
  query,
  addDoc,
  updateDoc,
  deleteDoc,
  doc,
  serverTimestamp
} from '../firebase'
import { session } from '../session'
import { useLiveDoc, useLiveQuery } from '../live'
import { useSave } from '../save'
import { isLiked, likesOf, MAX_COMMENT, MAX_CONTENT, MAX_TITLE, titleOf, toggleLike } from '../posts'
import { viewport } from '../viewport'
import { describeError } from '../utils/errors'
import { isSubmitKey } from '../utils/keys'
import { timeText } from '../utils/time'

export default {
  name: 'PostDetail',
  props: {
    id: { type: String, required: true }
  },
  setup(props) {
    const post = useLiveDoc(() => session.user && doc(db, 'posts', props.id))
    const comments = useLiveQuery(() => session.user && query(collection(db, 'posts', props.id, 'comments')))
    return {
      session,
      viewport,
      MAX_COMMENT,
      MAX_CONTENT,
      MAX_TITLE,
      describeError,
      isSubmitKey,
      timeText,
      titleOf,
      isLiked,
      likesOf,
      toggleLike,
      post: post.data,
      loading: post.loading,
      loadError: post.error,
      comments: comments.data,
      commentsLoading: comments.loading,
      commentError: comments.error,
      ...useSave()
    }
  },
  data() {
    return {
      editing: false,
      editTitle: '',
      editContent: '',
      newComment: ''
    }
  },
  computed: {
    sortedComments() {
      // One that is still being saved has no time yet and belongs at the end.
      const time = (comment) => (comment.createdAt ? comment.createdAt.getTime() : Number.MAX_SAFE_INTEGER)
      return [...this.comments].sort((a, b) => time(a) - time(b))
    },
    isOwn() {
      return this.post.uid === session.user.uid
    }
  },
  methods: {
    async addComment() {
      const text = this.newComment.trim()
      if (!text) return
      // Emptied right away, so a double click can't post the same comment twice.
      this.newComment = ''
      const saved = await this.save(addDoc(collection(db, 'posts', this.id, 'comments'), {
        uid: session.user.uid,
        author: session.user.name,
        text,
        createdAt: serverTimestamp()
      }))
      if (!saved && !this.newComment) this.newComment = text
    },
    removeComment(comment) {
      this.save(deleteDoc(doc(db, 'posts', this.id, 'comments', comment.id)))
    },
    startEdit() {
      this.editTitle = this.post.title || ''
      this.editContent = this.post.content || ''
      this.editing = true
    },
    async saveEdit() {
      const title = this.editTitle.trim()
      if (!title) return
      this.editing = false
      const saved = await this.save(updateDoc(doc(db, 'posts', this.id), { title, content: this.editContent.trim() }))
      if (!saved) this.editing = true
    },
    async removePost() {
      // Leave first: this page would otherwise flash "글을 찾을 수 없어요" while the post disappears.
      this.$router.push('/board')
      try {
        await deleteDoc(doc(db, 'posts', this.id))
      } catch (err) {
        message.error(describeError(err))
      }
    }
  }
}
</script>

<style scoped>
.post-detail {
  max-width: 800px;
  margin: 0 auto;
}

.back-link {
  display: inline-block;
  margin-bottom: 12px;
  color: var(--link);
}

.error {
  margin-bottom: 12px;
}

.title {
  margin-bottom: 4px;
  font-size: 22px;
}

.meta {
  margin-bottom: 20px;
  font-size: 13px;
  color: var(--muted);
}

.post-content {
  margin-bottom: 20px;
  line-height: 1.6;
  white-space: pre-wrap;
}

.edit-title,
.edit-content {
  margin-bottom: 12px;
}

.actions {
  display: flex;
  flex-wrap: wrap;
  gap: 8px;
}

.comments {
  margin-top: 32px;
  padding-top: 20px;
  border-top: 1px solid #f0f0f0;
}

.comments-title {
  margin-bottom: 12px;
  font-size: 16px;
}

.comment-list {
  margin: 0 0 16px;
  padding: 0;
  list-style: none;
}

.comment {
  padding: 10px 0;
  border-bottom: 1px solid #f0f0f0;
}

.comment-head {
  display: flex;
  align-items: center;
  gap: 8px;
  font-size: 13px;
}

.comment-author {
  font-weight: 600;
}

.comment-time {
  color: var(--muted);
}

.comment-delete {
  margin-left: auto;
  color: var(--danger);
}

.comment-text {
  margin: 4px 0 0;
  line-height: 1.5;
  white-space: pre-wrap;
}

.comment-empty {
  margin-bottom: 16px;
  color: var(--muted);
}

.comment-form {
  display: flex;
  align-items: flex-end;
  gap: 8px;
}

@media (pointer: coarse) {
  .back-link {
    padding: 8px 8px 8px 0;
    margin: -8px 0 4px;
  }

  .actions > .ant-btn,
  .comment-form > .ant-btn {
    height: 44px;
  }

  .comment-delete {
    height: 36px;
    padding: 0 12px;
  }
}
</style>
