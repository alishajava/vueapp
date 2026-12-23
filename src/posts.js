import { db, doc, updateDoc, arrayUnion, arrayRemove } from './firebase'
import { session } from './session'

// How much fits into each field; firestore.rules has the final say.
export const MAX_TITLE = 200
export const MAX_CONTENT = 20000
export const MAX_COMMENT = 500

export const titleOf = (post) => post.title || '(제목 없음)'

export const likesOf = (post) => (Array.isArray(post.likes) ? post.likes : [])

export const isLiked = (post) => !!session.user && likesOf(post).includes(session.user.uid)

export function toggleLike(post) {
  return updateDoc(doc(db, 'posts', post.id), {
    likes: isLiked(post) ? arrayRemove(session.user.uid) : arrayUnion(session.user.uid)
  })
}
