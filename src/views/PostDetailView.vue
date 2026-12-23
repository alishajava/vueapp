<template>
  <div>
    <!-- keyed, so going straight from one post to another starts clean -->
    <PostDetail :key="id" :id="id"/>
  </div>
</template>

<script>
import PostDetail from '../components/PostDetail.vue'

export default {
  name: 'PostDetailOnlyView',
  components: {
    PostDetail
  },
  props: {
    id: { type: String, required: true }
  }
}
</script>
