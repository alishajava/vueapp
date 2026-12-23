import { reactive } from 'vue'
import { message } from 'ant-design-vue'
import { auth, googleProvider, signInWithPopup, signOut, onAuthStateChanged } from './firebase'
import { describeError } from './utils/errors'

// Who is signed in, shared by every page. `ready` turns true once Firebase has answered.
export const session = reactive({ ready: false, user: null })

onAuthStateChanged(auth, (user) => {
  session.user = user && {
    uid: user.uid,
    // The name is shown to everyone on the board, so never fall back to the whole email address.
    name: user.displayName || (user.email || '').split('@')[0] || '이름 없음',
    photoURL: user.photoURL
  }
  session.ready = true
})

export async function login() {
  try {
    await signInWithPopup(auth, googleProvider)
  } catch (err) {
    // Closing the popup is a choice, not an error.
    if (err.code === 'auth/popup-closed-by-user' || err.code === 'auth/cancelled-popup-request') return
    message.error(describeError(err), 6)
  }
}

export async function logout() {
  try {
    await signOut(auth)
  } catch (err) {
    message.error(describeError(err))
  }
}
