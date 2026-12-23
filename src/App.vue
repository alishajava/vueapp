<template>
  <a-config-provider :locale="koKR">
    <a-layout class="shell">
      <a-layout-sider
        v-if="!viewport.compact"
        v-model:collapsed="sidebarHidden"
        collapsible
        :trigger="null"
        :width="200"
        :collapsed-width="0"
      >
        <div class="brand">할 일 · 게시판</div>
        <a-menu mode="inline" theme="dark" :items="menuItems" :selected-keys="[selectedMenuKey]" @click="openPage" />
      </a-layout-sider>
      <a-drawer
        v-else
        v-model:open="drawerOpen"
        placement="left"
        :width="240"
        :closable="false"
        :body-style="{ padding: 0, background: '#001529' }"
      >
        <div class="brand">할 일 · 게시판</div>
        <a-menu mode="inline" theme="dark" :items="menuItems" :selected-keys="[selectedMenuKey]" @click="openPage" />
      </a-drawer>

      <a-layout>
        <header class="top-bar">
          <a-button type="text" class="menu-btn" aria-label="메뉴" @click="toggleMenu"><MenuOutlined /></a-button>
          <h1 class="page-title">{{ $route.meta.title }}</h1>
          <template v-if="session.user">
            <a-avatar :src="session.user.photoURL" :size="28">{{ session.user.name[0] }}</a-avatar>
            <span class="top-user-name">{{ session.user.name }}</span>
            <a-button type="text" class="logout-btn" @click="logout">로그아웃</a-button>
          </template>
        </header>
        <a-alert
          v-if="offline"
          banner
          message="인터넷 연결이 끊겼어요. 지금 쓰는 내용은 다시 연결되면 저장되니, 그때까지 이 창을 닫지 마세요."
        />
        <a-layout-content class="content">
          <a-skeleton v-if="!session.ready" active class="page-skeleton" />
          <LoginCard v-else-if="!session.user" />
          <router-view v-else/>
        </a-layout-content>
      </a-layout>
    </a-layout>
  </a-config-provider>
</template>

<script>
import { h } from 'vue'
import { CheckSquareOutlined, HomeOutlined, MenuOutlined, MessageOutlined } from '@ant-design/icons-vue'
import koKR from 'ant-design-vue/es/locale/ko_KR'
import LoginCard from './components/LoginCard.vue'
import { session, logout } from './session'
import { viewport } from './viewport'

export default {
  name: 'App',
  components: { LoginCard, MenuOutlined },
  setup() {
    const menuItems = [
      { key: '/', label: '홈', icon: () => h(HomeOutlined) },
      { key: '/todos', label: '할 일 목록', icon: () => h(CheckSquareOutlined) },
      { key: '/board', label: '게시판', icon: () => h(MessageOutlined) }
    ]
    return { koKR, menuItems, session, logout, viewport }
  },
  data() {
    return { sidebarHidden: false, drawerOpen: false, offline: !navigator.onLine }
  },
  computed: {
    // Keep "게시판" highlighted on a post's detail page (/board/:id).
    selectedMenuKey() {
      return this.$route.path.startsWith('/board') ? '/board' : this.$route.path
    }
  },
  watch: {
    // A menu left open would otherwise come back by itself when a tablet is turned and turned back.
    'viewport.compact'() {
      this.drawerOpen = false
    }
  },
  mounted() {
    window.addEventListener('online', () => { this.offline = false })
    window.addEventListener('offline', () => { this.offline = true })
  },
  methods: {
    toggleMenu() {
      if (this.viewport.compact) this.drawerOpen = !this.drawerOpen
      else this.sidebarHidden = !this.sidebarHidden
    },
    openPage({ key }) {
      this.drawerOpen = false
      if (this.$route.path !== key) this.$router.push(key)
    }
  }
}
</script>

<style>
:root {
  /* Small text has to stay readable on white: all of these have a contrast of at least 4.5. */
  --muted: #666;
  --done: #767676;
  --link: #0958d9;
  --danger: #c0392b;
  --warning: #a84f00;
}

.shell {
  min-height: 100vh;
  font-family: Avenir, Helvetica, Arial, sans-serif;
  -webkit-font-smoothing: antialiased;
  -moz-osx-font-smoothing: grayscale;
  color: #2c3e50;
  /* Korean wraps between words; only something longer than the line, like a web address, is broken up. */
  word-break: keep-all;
  overflow-wrap: anywhere;
}

.brand {
  padding: 0 24px;
  color: #fff;
  font-size: 16px;
  font-weight: 600;
  line-height: 56px;
  white-space: nowrap;
}

.top-bar {
  position: sticky;
  top: 0;
  z-index: 10;
  display: flex;
  align-items: center;
  gap: 8px;
  height: 56px;
  padding: 0 24px 0 12px;
  background: #fff;
  border-bottom: 1px solid #f0f0f0;
}

.page-title {
  flex: 1;
  margin: 0;
  overflow: hidden;
  font-size: 18px;
  font-weight: 600;
  text-overflow: ellipsis;
  white-space: nowrap;
}

.top-user-name {
  max-width: 30vw;
  overflow: hidden;
  text-overflow: ellipsis;
  white-space: nowrap;
}

.logout-btn {
  padding: 4px 8px;
  color: var(--muted);
}

.content {
  padding: 16px 24px 24px;
}

.page-skeleton {
  max-width: 900px;
  margin: 24px auto;
}

@media (max-width: 640px) {
  .top-bar {
    padding: 0 4px;
  }

  .content {
    padding: 12px;
  }

  .ant-card .ant-card-head {
    padding: 0 16px;
  }

  .ant-card .ant-card-body {
    padding: 16px;
  }
}

/* iPhones zoom the whole page in when a field with smaller text gets the focus. */
@media (pointer: coarse) {
  input,
  textarea {
    font-size: 16px !important;
  }
}
</style>
