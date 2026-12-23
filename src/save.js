import { shallowRef } from 'vue'

// `save(write)` waits for a Firestore write and resolves to whether it worked; a failure is kept in
// `saveError` for the page to show.
export function useSave() {
  const saveError = shallowRef(null)

  async function save(write) {
    saveError.value = null
    try {
      await write
      return true
    } catch (err) {
      saveError.value = err
      return false
    }
  }

  return { save, saveError }
}
