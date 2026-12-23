<template>
  <div>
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
