import { createApp } from 'vue'
import {
  Alert,
  Avatar,
  Button,
  Card,
  Checkbox,
  ConfigProvider,
  Drawer,
  Empty,
  Input,
  Layout,
  Menu,
  Popconfirm,
  Radio,
  Skeleton
} from 'ant-design-vue'
import dayjs from 'dayjs'
import 'dayjs/locale/ko'
import 'ant-design-vue/dist/reset.css'
import App from './App.vue'
import router from './router'

dayjs.locale('ko')

const app = createApp(App)
// Only what the templates use as <a-…>; registering the whole library would make the first visit much slower.
const components = [
  Alert, Avatar, Button, Card, Checkbox, ConfigProvider, Drawer,
  Empty, Input, Layout, Menu, Popconfirm, Radio, Skeleton
]
components.forEach((component) => app.use(component))
app.use(router).mount('#app')
