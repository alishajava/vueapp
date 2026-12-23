<template>
  <a-skeleton v-if="loading" active />
  <a-empty v-else-if="posts.length === 0" description="아직 게시글이 없어요." />
  <div v-else>
    <draggable
      :model-value="posts"
      item-key="id"
      ghost-class="drag-ghost"
      :delay="250"
      :delay-on-touch-only="true"
      :touch-start-threshold="8"
      @update:model-value="(list) => $emit('reorder', list)"
      @contextmenu.prevent
    >
      <template #item="{ element: post }">
        <div class="post">
          <router-link :to="`/board/${post.id}`" class="post-link">
            <span class="post-title">{{ titleOf(post) }}</span>
            <span class="post-meta">{{ post.author }} · {{ timeText(post.createdAt) }}</span>
          </router-link>
          <button type="button" class="like-btn" :class="{ liked: isLiked(post) }" :aria-pressed="isLiked(post)" @click="$emit('like', post)">
            <span>추천 {{ likesOf(post).length }}</span>
          </button>
        </div>
      </template>
    </draggable>
    <p class="hint">꾹 눌러서 끌면 순서를 바꿀 수 있어요.</p>
  </div>
</template>

<script>
import draggable from 'vuedraggable'
import { isLiked, likesOf, titleOf } from '../posts'
import { timeText } from '../utils/time'

// The board for phones: one tappable row per post. PostGrid.vue is the version for wide screens.
export default {
  name: 'PostList',
  components: { draggable },
  props: {
    posts: { type: Array, required: true },
    loading: Boolean
  },
  emits: ['like', 'reorder'],
  setup() {
    return { isLiked, likesOf, titleOf, timeText }
  }
}
</script>

<style scoped>
.post {
  display: flex;
  align-items: center;
  gap: 12px;
  border-bottom: 1px solid #eee;
  background: #fff;
  -webkit-touch-callout: none;
  -webkit-user-select: none;
  user-select: none;
}

.drag-ghost {
  opacity: 0.4;
  background: #f5f5f5;
}

.post-link {
  flex: 1;
  min-width: 0;
  padding: 10px 0;
  color: inherit;
}

.post-title {
  display: -webkit-box;
  overflow: hidden;
  -webkit-box-orient: vertical;
  -webkit-line-clamp: 2;
  font-size: 15px;
  line-height: 1.45;
}

.post-meta {
  display: block;
  margin-top: 2px;
  font-size: 13px;
  color: var(--muted);
}

/* A small pill inside a target that is big enough for a finger. */
.like-btn {
  flex-shrink: 0;
  min-height: 44px;
  margin-right: -8px;
  padding: 0 8px;
  border: none;
  background: none;
  cursor: pointer;
}

.like-btn span {
  display: block;
  padding: 0 12px;
  border: 1px solid #d9d9d9;
  border-radius: 15px;
  color: #555;
  font-size: 13px;
  line-height: 28px;
}

.like-btn.liked span {
  border-color: var(--link);
  background: #e6f4ff;
  color: var(--link);
}

.hint {
  margin: 12px 0 0;
  font-size: 13px;
  color: var(--muted);
}
</style>
