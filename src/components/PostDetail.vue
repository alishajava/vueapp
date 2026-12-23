<template>
  <a-card class="post-detail">
    <a-button type="link" class="back-link" @click="goBack">← 목록으로</a-button>

    <a-spin v-if="!session.ready || loading" />
    <a-empty v-else-if="!session.user" description="게시판은 로그인 후 이용할 수 있어요." />
    <a-alert v-else-if="loadError" type="error" :message="describeError(loadError)" show-icon />
    <a-empty v-else-if="!post" description="글을 찾을 수 없어요." />

    <template v-else>
      <a-alert v-if="saveError" type="error" :message="describeError(saveError)" show-icon style="margin-bottom: 12px;" />

      <template v-if="!editing">
        <h2 class="title">{{ post.title || '(제목 없음)' }}</h2>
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
          <a-alert v-if="commentError" type="error" :message="describeError(commentError)" show-icon style="margin-bottom: 12px;" />
          <a-spin v-if="commentsLoading" />
          <ul v-else-if="sortedComments.length > 0" class="comment-list">
            <li v-for="c in sortedComments" :key="c.id" class="comment">
              <div class="comment-head">
                <span class="comment-author">{{ c.author }}</span>
                <span class="comment-time">{{ timeText(c.createdAt) }}</span>
                <a-button
                  v-if="c.uid === session.user.uid"
                  type="text"
                  danger
                  size="small"
                  class="comment-delete"
                  @click="removeComment(c)"
                >삭제</a-button>
              </div>
              <p class="comment-text">{{ c.text }}</p>
            </li>
          </ul>
          <p v-else-if="!commentError" class="comment-empty">아직 댓글이 없어요. 첫 댓글을 남겨보세요.</p>
          <div class="comment-form">
            <a-textarea v-model:value="newComment" placeholder="댓글을 입력하세요" :rows="2" :maxlength="500" />
            <a-button type="primary" @click="addComment">등록</a-button>
          </div>
        </section>
      </template>

      <template v-else>
        <a-input v-model:value="editTitle" placeholder="제목" class="edit-title" />
        <a-textarea v-model:value="editContent" placeholder="내용" :rows="8" class="edit-content" />
        <div class="actions">
          <a-button type="primary" @click="saveEdit">저장</a-button>
          <a-button @click="cancelEdit">취소</a-button>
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
import { isLiked, likesOf, toggleLike } from '../posts'
import { describeError } from '../utils/errors'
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
      describeError,
      timeText,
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
    goBack() {
      this.$router.push('/board')
    },
    startEdit() {
      this.editTitle = this.post.title || ''
      this.editContent = this.post.content || ''
      this.editing = true
    },
    cancelEdit() {
      this.editing = false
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
  margin: 40px auto 0;
  text-align: left;
}

.back-link {
  padding-left: 0;
  margin-bottom: 8px;
}

.title {
  margin-bottom: 4px;
}

.meta {
  color: #888;
  font-size: 13px;
  margin-bottom: 20px;
}

.post-content {
  white-space: pre-wrap;
  line-height: 1.6;
  margin-bottom: 20px;
}

.edit-title {
  margin-bottom: 12px;
}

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
  font-size: 16px;
  margin-bottom: 12px;
}

.comment-list {
  list-style: none;
  margin: 0 0 16px;
  padding: 0;
}

.comment {
  padding: 10px 0;
  border-bottom: 1px solid #f5f5f5;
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
  color: #999;
}

.comment-delete {
  margin-left: auto;
}

.comment-text {
  margin: 4px 0 0;
  white-space: pre-wrap;
  line-height: 1.5;
}

.comment-empty {
  color: #999;
  font-size: 14px;
  margin-bottom: 16px;
}

.comment-form {
  display: flex;
  gap: 8px;
  align-items: flex-end;
}

.comment-form :deep(textarea) {
  flex: 1;
}
</style>
