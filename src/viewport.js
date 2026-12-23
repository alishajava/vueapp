import { reactive } from 'vue'

// What kind of screen this is, kept up to date when the window changes.
export const viewport = reactive({})

function track(name, mediaQuery) {
  const media = window.matchMedia(mediaQuery)
  viewport[name] = media.matches
  media.addEventListener('change', () => { viewport[name] = media.matches })
}

track('phone', '(max-width: 640px)')
track('compact', '(max-width: 991px)') // no room for the sidebar: the menu opens over the page
track('touch', '(pointer: coarse)')
