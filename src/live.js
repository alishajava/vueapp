import { onScopeDispose, ref, shallowRef, watch } from 'vue'
import { db, collection, onSnapshot, query, where } from './firebase'
import { session } from './session'

// `createdAt` becomes a Date, or null while the server hasn't stamped it yet.
function read(snapshot) {
  const { createdAt, ...data } = snapshot.data()
  return { ...data, id: snapshot.id, createdAt: createdAt && createdAt.toDate ? createdAt.toDate() : null }
}

function useLive(makeTarget, empty, toData) {
  const data = shallowRef(empty)
  const loading = ref(false)
  const error = shallowRef(null)
  let stop = null

  watch(makeTarget, (target) => {
    if (stop) stop()
    stop = null
    data.value = empty
    error.value = null
    loading.value = !!target
    if (!target) return
    stop = onSnapshot(target, (snapshot) => {
      data.value = toData(snapshot)
      loading.value = false
    }, (err) => {
      error.value = err
      loading.value = false
    })
  }, { immediate: true })
  onScopeDispose(() => { if (stop) stop() })

  return { data, loading, error }
}

// Live Firestore data for as long as the component exists. The callback returns what to listen to, or
// null while there is nothing to load (e.g. signed out); it runs again when anything it uses changes.
// `loading` stays true until the first answer, so "nothing here yet" is never shown too early.
export const useLiveQuery = (makeQuery) => useLive(makeQuery, [], (snapshot) => snapshot.docs.map(read))
export const useLiveDoc = (makeRef) => useLive(makeRef, null, (snapshot) => (snapshot.exists() ? read(snapshot) : null))

// Sorted in the browser (utils/order.js): an orderBy here would leave out items that have no `order` yet.
export const useMyTodos = () => useLiveQuery(() => (
  session.user && query(collection(db, 'todos'), where('uid', '==', session.user.uid))
))
export const usePosts = () => useLiveQuery(() => session.user && query(collection(db, 'posts')))
