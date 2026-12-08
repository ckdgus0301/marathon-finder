// 웹(아이폰 홈 화면 앱 포함)용 기기 저장소: 브라우저 localStorage
const Storage = {
  getItemSync(key: string): string | null {
    try {
      return window.localStorage.getItem(key);
    } catch {
      return null;
    }
  },
  setItemSync(key: string, value: string) {
    try {
      window.localStorage.setItem(key, value);
    } catch {
      // 저장 공간이 없거나 사생활 보호 모드
    }
  },
};
export default Storage;
