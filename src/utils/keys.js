// Ctrl+Enter or Cmd+Enter. While a Hangul syllable is still being composed the browser sends the key
// twice, the first time without the last syllable; only the second one counts.
export function isSubmitKey(event) {
  return event.key === 'Enter' && (event.ctrlKey || event.metaKey) && !event.isComposing
}
