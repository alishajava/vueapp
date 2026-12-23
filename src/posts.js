import { db, doc, updateDoc, arrayUnion, arrayRemove } from './firebase'
import { session } from './session'

export const likesOf = (post) => (Array.isArray(post.likes) ? post.likes : [])

export const isLiked = (post) => !!session.user && likesOf(post).includes(session.user.uid)

export function toggleLike(post) {
  return updateDoc(doc(db, 'posts', post.id), {
    likes: isLiked(post) ? arrayRemove(session.user.uid) : arrayUnion(session.user.uid)
  })
}
