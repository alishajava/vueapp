// `date` is null for the moment between saving something and hearing back from the server.
export const timeText = (date) => (date ? date.toLocaleString('ko-KR') : '방금')
