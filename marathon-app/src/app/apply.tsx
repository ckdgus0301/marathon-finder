import { Stack, useLocalSearchParams } from 'expo-router';
import { useRef, useState } from 'react';
import { ActivityIndicator, Alert, Linking, Pressable, StyleSheet, Text, View } from 'react-native';
import { WebView as RNWebView } from 'react-native-webview';
import { colors } from '@/lib/theme';

// 대회 접수 페이지를 앱 안에서 연다 (회원가입·로그인·결제까지 앱 안에서 진행)
const WebView = RNWebView as any;
type WebViewHandle = { goBack: () => void; reload: () => void };

/** 결제 앱(카드사·카카오페이·토스 등) 호출 주소를 휴대폰 앱으로 넘긴다 */
async function openAppLink(url: string) {
  if (url.startsWith('intent://') || url.startsWith('intent:')) {
    const hash = url.indexOf('#Intent;');
    const params = hash >= 0 ? url.slice(hash + 8).split(';') : [];
    const get = (k: string) => params.find((p) => p.startsWith(`${k}=`))?.slice(k.length + 1);
    const scheme = get('scheme');
    const pkg = get('package');
    const fallback = get('S.browser_fallback_url');
    const body = url.slice(url.indexOf('://') + 3, hash >= 0 ? hash : undefined);
    try {
      if (scheme) {
        await Linking.openURL(`${scheme}://${body}`);
        return;
      }
    } catch {
      // 앱이 없으면 아래로
    }
    if (pkg) {
      Linking.openURL(`market://details?id=${pkg}`).catch(() =>
        Alert.alert('결제 앱이 필요해요', '결제 앱을 설치한 뒤 다시 시도해 주세요.'),
      );
      return;
    }
    if (fallback) Linking.openURL(decodeURIComponent(fallback)).catch(() => {});
    return;
  }
  Linking.openURL(url).catch(() =>
    Alert.alert('앱을 열 수 없어요', '해당 앱이 설치되어 있는지 확인해 주세요.'),
  );
}

export default function ApplyScreen() {
  const { url, name } = useLocalSearchParams<{ url: string; name?: string }>();
  const web = useRef<WebViewHandle>(null);
  const [loading, setLoading] = useState(true);
  const [canBack, setCanBack] = useState(false);
  const [current, setCurrent] = useState(url);

  if (!url) return null;

  return (
    <View style={styles.screen}>
      <Stack.Screen options={{ title: name ? `${name} 신청` : '대회 신청' }} />

      <View style={styles.bar}>
        <Pressable style={styles.barBtn} disabled={!canBack} onPress={() => web.current?.goBack()}>
          <Text style={[styles.barText, !canBack && styles.barOff]}>‹ 이전</Text>
        </Pressable>
        <Pressable style={styles.barBtn} onPress={() => web.current?.reload()}>
          <Text style={styles.barText}>새로고침</Text>
        </Pressable>
        <Pressable style={styles.barBtn} onPress={() => Linking.openURL(current ?? url)}>
          <Text style={styles.barText}>브라우저로 열기</Text>
        </Pressable>
      </View>

      <WebView
        ref={web}
        source={{ uri: url }}
        style={styles.web}
        originWhitelist={['*']}
        javaScriptEnabled
        domStorageEnabled
        thirdPartyCookiesEnabled
        sharedCookiesEnabled
        setSupportMultipleWindows={false}
        allowsBackForwardNavigationGestures
        onLoadEnd={() => setLoading(false)}
        onNavigationStateChange={(s: { canGoBack: boolean; url: string }) => {
          setCanBack(s.canGoBack);
          setCurrent(s.url);
        }}
        onShouldStartLoadWithRequest={(req: { url: string }) => {
          if (/^(https?|about|data|blob|javascript):/i.test(req.url)) return true;
          openAppLink(req.url);
          return false;
        }}
      />
      {loading && (
        <View style={styles.loading}>
          <ActivityIndicator color={colors.brand} />
          <Text style={styles.loadingText}>접수 페이지를 여는 중</Text>
        </View>
      )}
      <Text style={styles.note}>
        접수·결제는 대회 주최 측 사이트에서 진행돼요. 결제가 안 되면 ‘브라우저로 열기’를 눌러 주세요.
      </Text>
    </View>
  );
}

const styles = StyleSheet.create({
  screen: { flex: 1, backgroundColor: colors.bg },
  bar: {
    flexDirection: 'row',
    backgroundColor: colors.card,
    borderBottomWidth: StyleSheet.hairlineWidth,
    borderBottomColor: colors.border,
  },
  barBtn: { flex: 1, paddingVertical: 10, alignItems: 'center' },
  barText: { fontSize: 13, fontWeight: '700', color: colors.brand },
  barOff: { color: colors.textMuted },
  web: { flex: 1 },
  loading: {
    position: 'absolute',
    top: 60,
    left: 0,
    right: 0,
    alignItems: 'center',
    gap: 8,
  },
  loadingText: { fontSize: 13, color: colors.textSub },
  note: {
    fontSize: 11,
    color: colors.textMuted,
    backgroundColor: colors.card,
    paddingHorizontal: 14,
    paddingVertical: 8,
  },
});
