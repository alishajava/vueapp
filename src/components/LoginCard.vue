<template>
  <a-card class="login-card">
    <h2>할 일 · 게시판</h2>
    <p>할 일을 마감일과 함께 정리하고, 게시판에서 다른 사람들과 이야기할 수 있어요.</p>
    <a-button type="primary" size="large" @click="login">Google로 로그인</a-button>
    <p class="note">할 일은 나만 볼 수 있어요. 게시판에 쓴 글은 이름과 함께 로그인한 모두에게 보여요.</p>
  </a-card>
</template>

<script>
import { login } from '../session'

export default {
  name: 'LoginCard',
  setup() {
    return { login }
  }
}
</script>

<style scoped>
.login-card {
  max-width: 480px;
  margin: 8vh auto 0;
  text-align: center;
}

.login-card h2 {
  margin: 8px 0 12px;
  font-size: 22px;
}

.login-card p {
  margin-bottom: 20px;
  line-height: 1.6;
}

.login-card .note {
  margin: 20px 0 4px;
  font-size: 13px;
  color: var(--muted);
}
</style>
