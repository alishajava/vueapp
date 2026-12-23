const format = new Intl.DateTimeFormat('ko-KR', { dateStyle: 'medium', timeStyle: 'short' })

// `date` is null for the moment between saving something and hearing back from the server.
export const timeText = (date) => (date ? format.format(date) : '방금')
