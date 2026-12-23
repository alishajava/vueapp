import { ref } from 'vue'

const pad = (n) => String(n).padStart(2, '0')

// Local calendar date as 'YYYY-MM-DD' (not UTC: toISOString() would shift the day for early-morning times in Korea).
export function localDateString(date) {
  return `${date.getFullYear()}-${pad(date.getMonth() + 1)}-${pad(date.getDate())}`
}

// '2026-12-05' -> '12/5'
export function shortDate(dateString) {
  const [, month, day] = dateString.split('-')
  return `${Number(month)}/${Number(day)}`
}

// Checked every minute, so a page left open past midnight stays right.
export const today = ref(localDateString(new Date()))
setInterval(() => { today.value = localDateString(new Date()) }, 60000)

// 'overdue' | 'today' | '' — dueDate is a local 'YYYY-MM-DD' string, so plain string comparison works.
export function dueStatus(todo) {
  if (!todo.dueDate || todo.done) return ''
  if (todo.dueDate < today.value) return 'overdue'
  if (todo.dueDate === today.value) return 'today'
  return ''
}
