import { router, Stack, useLocalSearchParams } from 'expo-router';
import { Linking, Pressable, ScrollView, StyleSheet, Text, View } from 'react-native';
import { colors, shadow } from '@/lib/theme';

// 웹앱(아이폰 홈 화면 앱)용 대회 신청 화면.
// 접수 사이트는 대부분 다른 사이트 안에 띄우는 것을 막아 두어서, 접수 페이지를 새 창으로 연다.

const isWebUrl = (url?: string): url is string => !!url && /^https?:\/\//i.test(url);

/** 휴대폰 앱의 '삼성 인터넷으로 열기'와 같은 이름 — 웹앱에서는 새 창으로 연다 */
export async function openInSamsung(url: string) {
  if (isWebUrl(url)) await Linking.openURL(url);
}

function hostOf(url: string) {
  try {
    return new URL(url).host.replace(/^www\./, '');
  } catch {
    return '';
  }
}

export default function ApplyScreen() {
  const { url, name } = useLocalSearchParams<{ url: string; name?: string }>();
  const ok = isWebUrl(url);

  return (
    <ScrollView style={styles.screen} contentContainerStyle={styles.container}>
      <Stack.Screen options={{ title: name ? `${name} 신청` : '대회 신청' }} />

      <View style={styles.card}>
        <Text style={styles.title}>🏁 {name || '대회'} 신청</Text>
        <Text style={styles.desc}>접수·결제는 대회 주최 측 사이트에서 진행돼요.</Text>
        {ok && !!hostOf(url) && <Text style={styles.host}>접수 사이트 · {hostOf(url)}</Text>}
        <Pressable
          style={[styles.button, styles.buttonFill, !ok && styles.buttonOff]}
          disabled={!ok}
          onPress={() => openInSamsung(url)}
        >
          <Text style={styles.buttonText}>{ok ? '접수 페이지 열기 ↗' : '접수 페이지 주소가 없어요'}</Text>
        </Pressable>
      </View>

      <View style={styles.card}>
        <Text style={styles.tipTitle}>이렇게 진행돼요</Text>
        <Text style={styles.tip}>• 접수 페이지는 새 창으로 열려요.</Text>
        <Text style={styles.tip}>• 회원가입·로그인·결제를 그 창에서 마치세요.</Text>
        <Text style={styles.tip}>• 다 끝나면 창을 닫고 이 앱으로 돌아오면 돼요.</Text>
      </View>

      <Pressable
        style={[styles.button, styles.buttonOutline]}
        onPress={() => (router.canGoBack() ? router.back() : router.replace('/'))}
      >
        <Text style={[styles.buttonText, styles.buttonTextOutline]}>대회 정보로 돌아가기</Text>
      </Pressable>
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  screen: { flex: 1, backgroundColor: colors.bg },
  container: { padding: 16, gap: 12, paddingBottom: 40 },
  card: { backgroundColor: colors.card, borderRadius: 18, padding: 18, gap: 8, ...shadow },
  title: { fontSize: 18, fontWeight: '800', color: colors.text },
  desc: { fontSize: 14, color: colors.textSub, lineHeight: 20 },
  host: { fontSize: 13, color: colors.textMuted },
  tipTitle: { fontSize: 15, fontWeight: '700', color: colors.text },
  tip: { fontSize: 14, color: colors.textSub, lineHeight: 21 },
  button: { borderRadius: 14, paddingVertical: 16, alignItems: 'center', marginTop: 6 },
  buttonFill: { backgroundColor: colors.brand },
  buttonOff: { backgroundColor: colors.textMuted },
  buttonOutline: { backgroundColor: colors.card, borderWidth: 1, borderColor: colors.brand },
  buttonText: { fontSize: 15, fontWeight: '700', color: '#fff' },
  buttonTextOutline: { color: colors.brand },
});
