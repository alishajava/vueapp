import { db, doc, writeBatch } from '../firebase'

// Items saved before ordering existed have no `order`; they fall back to their creation time.
function position(item) {
  if (Number.isFinite(item.order)) return item.order
  return item.createdAt ? item.createdAt.getTime() : 0
}

export const inOrder = (items) => [...items].sort((a, b) => position(a) - position(b))

export const topPosition = (items) => (items.length > 0 ? Math.min(...items.map(position)) : 0) - 1

// One batch, so the new order is saved completely or not at all and nobody sees it half done.
export async function saveOrder(collectionName, items) {
  const batch = writeBatch(db)
  items.forEach((item, index) => {
    if (item.order !== index) batch.update(doc(db, collectionName, item.id), { order: index })
  })
  await batch.commit()
}
