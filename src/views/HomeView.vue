<template>
  <div class="home">
    <HomeGreeting/>
    <HomeHighlights/>
    <TodoStats/>
  </div>
</template>

<script>
import HomeGreeting from '../components/HomeGreeting.vue'
import HomeHighlights from '../components/HomeHighlights.vue'
import TodoStats from '../components/TodoStats.vue'

export default {
  name: 'HomeView',
  components: {
    HomeGreeting,
    HomeHighlights,
    TodoStats
  }
}
</script>

<style scoped>
.home {
  max-width: 1300px;
  margin: 0 auto;
}
</style>
