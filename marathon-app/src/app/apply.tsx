import { Stack, useLocalSearchParams } from 'expo-router';
import { useCallback, useEffect, useRef, useState } from 'react';
import { ActivityIndicator, Alert, BackHandler, Linking, Platform, Pressable, StyleSheet, Text, View } from 'react-native';
import { WebView as RNWebView } from 'react-native-webview';
import { colors } from '@/lib/theme';

// 대회 접수 페이지를 앱 안에서 연다 (회원가입·로그인·결제까지 앱 안에서 진행)
const WebView = RNWebView as any;
type WebViewHandle = { goBack: () => void; reload: () => void };

/** 삼성 인터넷으로 이어서 열기 (없으면 기본 브라우저) */
export async function openInSamsung(url: string) {
  if (Platform.OS === 'android') {
    try {
      await Linking.openURL(`samsunginternet://open?url=${encodeURIComponent(url)}`);
      return;
    } catch {
      // 삼성 인터넷이 없으면 기본 브라우저
    }
  }
  Linking.openURL(url).catch(() => Alert.alert('브라우저를 열 수 없어요'));
}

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
  const fellBack = useRef(false);

  // 휴대폰 뒤로 가기: 접수 페이지 안에서 먼저 뒤로
  useEffect(() => {
    const sub = BackHandler.addEventListener('hardwareBackPress', () => {
      if (canBack) {
        web.current?.goBack();
        return true;
      }
      return false;
    });
    return () => sub.remove();
  }, [canBack]);

  /** 앱 안에서 안 열리면 삼성 인터넷으로 자동으로 넘긴다 */
  const fallback = useCallback(
    (why: string) => {
      if (fellBack.current) return;
      fellBack.current = true;
      const target = current ?? url;
      Alert.alert('삼성 인터넷으로 이어서 할게요', `${why}\n같은 페이지를 삼성 인터넷으로 열어 신청을 계속할 수 있어요.`, [
        { text: '앱에 남기', style: 'cancel', onPress: () => (fellBack.current = false) },
        { text: '삼성 인터넷으로 열기', onPress: () => target && openInSamsung(target) },
      ]);
    },
    [current, url],
  );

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
        <Pressable style={styles.barBtn} onPress={() => openInSamsung(current ?? url)}>
          <Text style={styles.barText}>삼성 인터넷으로</Text>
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
        mixedContentMode="always"
        allowFileAccess={false}
        allowFileAccessFromFileURLs={false}
        allowUniversalAccessFromFileURLs={false}
        saveFormDataDisabled
        allowsInlineMediaPlayback
        javaScriptCanOpenWindowsAutomatically
        setSupportMultipleWindows={false}
        allowsBackForwardNavigationGestures
        onLoadEnd={() => setLoading(false)}
        onNavigationStateChange={(s: { canGoBack: boolean; url: string }) => {
          setCanBack(s.canGoBack);
          if (/^https?:/i.test(s.url)) setCurrent(s.url);
        }}
        onShouldStartLoadWithRequest={(req: { url: string }) => {
          if (/^(https?|about|blob):/i.test(req.url)) return true;
          // 휴대폰 파일·내부 데이터 주소는 열지 않는다
          if (/^(file|content|data|javascript):/i.test(req.url)) return false;
          openAppLink(req.url);
          return false;
        }}
        onError={() => fallback('이 페이지는 앱 안에서 열리지 않아요.')}
        onHttpError={(e: { nativeEvent: { statusCode: number; url: string } }) => {
          if (e.nativeEvent.statusCode >= 500) fallback('접수 사이트에서 오류가 났어요.');
        }}
        onRenderProcessGone={() => web.current?.reload()}
      />
      {loading && (
        <View style={styles.loading}>
          <ActivityIndicator color={colors.brand} />
          <Text style={styles.loadingText}>접수 페이지를 여는 중</Text>
        </View>
      )}
      <Text style={styles.note}>
        접수·결제는 대회 주최 측 사이트에서 진행돼요. 결제가 멈추거나 안 넘어가면 위의 ‘삼성 인터넷으로’를 눌러
        이어서 하세요. 로그인 상태는 다시 해야 할 수 있어요.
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
