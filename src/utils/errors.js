const MESSAGES = {
  'permission-denied': '권한이 없어요. Firebase 콘솔 → Firestore Database → 규칙에 최신 firestore.rules가 게시되어 있는지 확인해 주세요.',
  unauthenticated: '로그인이 풀렸어요. 다시 로그인해 주세요.',
  unavailable: '서버에 연결하지 못했어요. 인터넷 연결을 확인해 주세요.',
  'resource-exhausted': '오늘 사용할 수 있는 양을 다 썼어요. 시간이 지나면 다시 쓸 수 있어요.',
  'auth/network-request-failed': '서버에 연결하지 못했어요. 인터넷 연결을 확인해 주세요.',
  'auth/popup-blocked': '로그인 창이 차단됐어요. 브라우저에서 이 사이트의 팝업을 허용한 뒤 다시 눌러 주세요.',
  'auth/unauthorized-domain': '이 주소에서는 로그인할 수 없어요. Firebase 콘솔 → Authentication → 설정 → 승인된 도메인을 확인해 주세요.'
}

export function describeError(err) {
  return MESSAGES[err.code] || `문제가 발생했어요: ${err.message || err}`
}
