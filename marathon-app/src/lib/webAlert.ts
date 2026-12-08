// 웹앱에서는 React Native의 Alert 창이 뜨지 않아서, 브라우저 기본 확인 창으로 대신 띄운다
import { Alert, Platform, type AlertButton } from 'react-native';

if (Platform.OS === 'web' && typeof window !== 'undefined') {
  Alert.alert = (title: string, message?: string, buttons?: AlertButton[]) => {
    const text = [title, message].filter(Boolean).join('\n\n');
    const list = buttons ?? [];
    if (list.length < 2) {
      window.alert(text);
      list[0]?.onPress?.();
      return;
    }
    const cancel = list.find((b) => b.style === 'cancel') ?? list[0];
    const ok = list.find((b) => b !== cancel) ?? list[list.length - 1];
    if (window.confirm(`${text}\n\n[확인] ${ok.text ?? '확인'}   [취소] ${cancel.text ?? '취소'}`)) ok.onPress?.();
    else cancel.onPress?.();
  };
}
