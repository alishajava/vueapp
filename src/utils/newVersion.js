import { message } from 'ant-design-vue'

const RELOADED_AT = 'reloaded-at'

// File names change with every deploy, so a tab that was already open asks for files that are gone.
// Reloading picks up the new version. If that was tried moments ago, or there is no connection,
// reloading will not help: say so instead of reloading in circles.
export function loadNewVersion(path) {
  const justReloaded = Date.now() - Number(sessionStorage.getItem(RELOADED_AT)) < 20000
  if (justReloaded || !navigator.onLine) {
    message.error('화면을 불러오지 못했어요. 인터넷 연결을 확인하고 새로고침해 주세요.', 8)
    return
  }
  sessionStorage.setItem(RELOADED_AT, Date.now())
  window.history.replaceState(window.history.state, '', `#${path}`)
  window.location.reload()
}
