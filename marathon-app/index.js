// 앱 진입점: 화면 코드가 로드되기 전에 오류 처리기를 먼저 건다.
// 시작 중 자바스크립트 오류가 나면 앱이 꺼지는 대신 오류 내용을 띄운다 (원인 확인용).
const { Alert } = require('react-native');

const eu = global.ErrorUtils;
if (eu) {
  const prev = eu.getGlobalHandler();
  let shown = false;
  eu.setGlobalHandler((e, fatal) => {
    if (!fatal) return prev(e, fatal);
    if (shown) return;
    shown = true;
    const msg = `${(e && e.name) || ''}: ${(e && e.message) || e}\n\n${((e && e.stack) || '').split('\n').slice(0, 6).join('\n')}`;
    setTimeout(() => Alert.alert('시작 오류 (캡처해 주세요)', msg.slice(0, 900)), 300);
  });
}

require('expo-router/entry');
