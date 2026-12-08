import { Ionicons } from '@expo/vector-icons';
import { useMemo, useState } from 'react';
import { Alert, Platform, Switch } from 'react-native';

const IS_WEB = Platform.OS === 'web';
import { alertsOn, checkAndNotify, disableAlerts, enableAlerts } from '@/lib/videoAlerts';
import {
  FlatList,
  Image,
  Linking,
  Pressable,
  RefreshControl,
  ScrollView,
  StyleSheet,
  Text,
  View,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { YOUTUBERS } from '@/data/youtubers';
import { timeAgo, useVideos, type Video, viewsLabel } from '@/lib/videos';
import { colors, shadow } from '@/lib/theme';

const CHANNEL = Object.fromEntries(YOUTUBERS.map((y) => [y.id, y]));
const isNew = (v: Video) => Date.now() - new Date(v.published).getTime() < 48 * 3600e3;

export default function VideosScreen() {
  const { videos, loading, refresh, at } = useVideos();
  const [channel, setChannel] = useState('');
  const [noShorts, setNoShorts] = useState(false);
  const [alert, setAlert] = useState(() => !IS_WEB && alertsOn());
  const toggleAlert = async (on: boolean) => {
    if (!on) {
      await disableAlerts();
      setAlert(false);
      return;
    }
    const ok = await enableAlerts();
    setAlert(ok);
    if (!ok) Alert.alert('알림 권한이 필요해요', '휴대폰 설정 > 앱 > 알림에서 허용해 주세요.');
  };
  const pull = async () => {
    const list = await refresh();
    if (list.length) checkAndNotify(list);
  };

  const latestBy = useMemo(() => {
    const m: Record<string, Video> = {};
    for (const v of videos) if (!m[v.channelId]) m[v.channelId] = v;
    return m;
  }, [videos]);

  const list = useMemo(
    () => videos.filter((v) => (!channel || v.channelId === channel) && (!noShorts || !v.short)).slice(0, 80),
    [videos, channel, noShorts],
  );
  const newCount = videos.filter(isNew).length;
  const sel = channel ? CHANNEL[channel] : null;

  const header = (
    <View>
      <View style={styles.head}>
        <Text style={styles.title}>새로운 영상 알림</Text>
        <Text style={styles.sub}>유튜브 영상이 새롭게 올라오는 마라토너 유튜버</Text>
      </View>

      <View style={[styles.card, styles.alertCard]}>
        <View style={[styles.alertIcon, alert && { backgroundColor: colors.brandSoft }]}>
          <Ionicons name={alert ? 'notifications' : 'notifications-off-outline'} size={20} color={alert ? colors.brand : colors.textMuted} />
        </View>
        <View style={{ flex: 1 }}>
          <Text style={styles.alertTitle}>{IS_WEB ? '새 영상 모아 보기' : `새 영상 알림 ${alert ? '켜짐' : '꺼짐'}`}</Text>
          <Text style={styles.alertSub}>
            {IS_WEB
              ? `${YOUTUBERS.length}개 채널의 새 영상에 NEW 표시를 해 드려요 (웹앱은 휴대폰 알림 미지원)`
              : `${YOUTUBERS.length}개 채널에 새 영상이 올라오면 알려 드려요`}
          </Text>
        </View>
        {!IS_WEB && <Switch value={alert} onValueChange={toggleAlert} trackColor={{ true: colors.brand, false: colors.border }} thumbColor="#fff" />}
      </View>

      <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={styles.chs}>
        <Pressable style={styles.ch} onPress={() => setChannel('')}>
          <View style={[styles.ring, !channel && styles.ringOn]}>
            <View style={[styles.avatar, styles.allAvatar]}>
              <Ionicons name="grid" size={22} color={channel ? colors.textSub : colors.brand} />
            </View>
          </View>
          <Text style={[styles.chName, !channel && styles.chNameOn]}>전체</Text>
        </Pressable>
        {YOUTUBERS.map((y) => {
          const fresh = latestBy[y.id] && isNew(latestBy[y.id]);
          const on = channel === y.id;
          return (
            <Pressable key={y.id} style={styles.ch} onPress={() => setChannel(on ? '' : y.id)}>
              <View style={[styles.ring, fresh && styles.ringNew, on && styles.ringOn]}>
                <Image source={{ uri: y.avatar }} style={styles.avatar} />
              </View>
              {fresh && <View style={styles.dot} />}
              <Text style={[styles.chName, on && styles.chNameOn]} numberOfLines={1}>
                {y.name}
              </Text>
            </Pressable>
          );
        })}
      </ScrollView>

      {sel ? (
        <Pressable style={[styles.card, styles.selCard]} onPress={() => Linking.openURL(`https://www.youtube.com/${sel.handle}`)}>
          <Image source={{ uri: sel.avatar }} style={styles.selAvatar} />
          <View style={{ flex: 1 }}>
            <Text style={styles.selName}>{sel.name}</Text>
            <Text style={styles.selTag}>{sel.tag}</Text>
          </View>
          <View style={styles.ytBtn}>
            <Ionicons name="logo-youtube" size={16} color="#fff" />
            <Text style={styles.ytBtnText}>채널</Text>
          </View>
        </Pressable>
      ) : null}

      <View style={styles.bar}>
        <Text style={styles.barText}>
          {channel ? '최근 영상' : '최근 48시간 새 영상 '}
          {!channel && <Text style={styles.barNum}>{newCount}</Text>}
          {!channel && '개'}
        </Text>
        <Pressable style={[styles.toggle, noShorts && styles.toggleOn]} onPress={() => setNoShorts((v) => !v)}>
          <Ionicons
            name={noShorts ? 'checkmark-circle' : 'ellipse-outline'}
            size={16}
            color={noShorts ? colors.brand : colors.textMuted}
          />
          <Text style={[styles.toggleText, noShorts && { color: colors.brand }]}>쇼츠 빼기</Text>
        </Pressable>
      </View>
    </View>
  );

  return (
    <SafeAreaView style={styles.screen} edges={['top']}>
      <FlatList
        data={list}
        keyExtractor={(v) => v.id}
        ListHeaderComponent={header}
        renderItem={({ item: v }) => {
          const y = CHANNEL[v.channelId];
          return (
            <Pressable
              style={({ pressed }) => [styles.card, styles.row, pressed && { opacity: 0.85 }]}
              onPress={() => Linking.openURL(`https://www.youtube.com/watch?v=${v.id}`)}
            >
              <View style={styles.rowText}>
                <Text style={styles.vTitle} numberOfLines={3}>
                  {v.title}
                </Text>
                <View style={styles.meta}>
                  <Image source={{ uri: y?.avatar }} style={styles.miniAvatar} />
                  <Text style={styles.metaText} numberOfLines={1}>
                    {y?.name}
                  </Text>
                </View>
                <Text style={styles.metaLight}>
                  {timeAgo(v.published)}
                  {v.views ? ` · ${viewsLabel(v.views)}` : ''}
                </Text>
              </View>
              <View>
                <Image source={{ uri: v.thumb }} style={[styles.thumb, v.short && styles.thumbShort]} />
                {isNew(v) && <Text style={styles.newBadge}>NEW</Text>}
                {v.short && <Text style={styles.shortBadge}>Shorts</Text>}
              </View>
            </Pressable>
          );
        }}
        ListEmptyComponent={
          <View style={styles.empty}>
            <Ionicons name={loading ? 'hourglass-outline' : 'cloud-offline-outline'} size={34} color={colors.textMuted} />
            <Text style={styles.emptyText}>{loading ? '새 영상을 불러오는 중이에요' : '영상을 불러오지 못했어요.\n아래로 당겨 다시 시도해 주세요.'}</Text>
          </View>
        }
        ListFooterComponent={
          list.length ? (
            <Text style={styles.footer}>
              영상을 누르면 유튜브에서 열려요.{at ? ` · ${timeAgo(new Date(at).toISOString())} 확인` : ''}
            </Text>
          ) : undefined
        }
        refreshControl={
          <RefreshControl refreshing={loading && !!videos.length} onRefresh={() => void pull()} tintColor={colors.brand} colors={[colors.brand]} />
        }
        contentContainerStyle={styles.list}
        initialNumToRender={8}
      />
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  screen: { flex: 1, backgroundColor: colors.bg },
  list: { paddingBottom: 30 },
  head: { paddingHorizontal: 20, paddingTop: 16, paddingBottom: 6 },
  title: { fontSize: 26, fontWeight: '800', color: colors.text, letterSpacing: -0.6 },
  sub: { fontSize: 15, color: colors.textMuted, marginTop: 4 },
  chs: { paddingHorizontal: 16, paddingVertical: 14, gap: 12 },
  ch: { alignItems: 'center', width: 64 },
  ring: { padding: 2.5, borderRadius: 34, borderWidth: 2, borderColor: 'transparent' },
  ringNew: { borderColor: '#FF5A4E' },
  ringOn: { borderColor: colors.brand },
  avatar: { width: 54, height: 54, borderRadius: 27, backgroundColor: colors.chip },
  allAvatar: { alignItems: 'center', justifyContent: 'center', backgroundColor: colors.card, borderWidth: 1, borderColor: colors.border },
  dot: {
    position: 'absolute',
    top: 2,
    right: 4,
    width: 12,
    height: 12,
    borderRadius: 6,
    backgroundColor: '#FF5A4E',
    borderWidth: 2,
    borderColor: colors.bg,
  },
  chName: { fontSize: 12, color: colors.textSub, marginTop: 6, maxWidth: 64 },
  chNameOn: { color: colors.brand, fontWeight: '700' },
  card: { backgroundColor: colors.card, borderRadius: 18, ...shadow },
  alertCard: { flexDirection: 'row', alignItems: 'center', gap: 12, marginHorizontal: 16, marginTop: 10, padding: 14 },
  alertIcon: { width: 40, height: 40, borderRadius: 12, backgroundColor: colors.chip, alignItems: 'center', justifyContent: 'center' },
  alertTitle: { fontSize: 15, fontWeight: '800', color: colors.text },
  alertSub: { fontSize: 12, color: colors.textSub, marginTop: 2 },
  selCard: { flexDirection: 'row', alignItems: 'center', gap: 12, marginHorizontal: 16, marginBottom: 4, padding: 14 },
  selAvatar: { width: 44, height: 44, borderRadius: 22 },
  selName: { fontSize: 16, fontWeight: '800', color: colors.text },
  selTag: { fontSize: 13, color: colors.textSub, marginTop: 2 },
  ytBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
    backgroundColor: '#FF0033',
    paddingHorizontal: 11,
    paddingVertical: 7,
    borderRadius: 10,
  },
  ytBtnText: { fontSize: 13, fontWeight: '700', color: '#fff' },
  bar: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: 20,
    paddingTop: 10,
    paddingBottom: 4,
  },
  barText: { fontSize: 14, color: colors.textSub },
  barNum: { color: colors.brand, fontWeight: '800' },
  toggle: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
    paddingHorizontal: 10,
    paddingVertical: 6,
    borderRadius: 16,
    borderWidth: 1,
    borderColor: colors.border,
    backgroundColor: colors.card,
  },
  toggleOn: { borderColor: colors.brand, backgroundColor: colors.brandSoft },
  toggleText: { fontSize: 13, color: colors.textSub, fontWeight: '600' },
  row: { flexDirection: 'row', gap: 14, marginHorizontal: 16, marginTop: 12, padding: 16 },
  rowText: { flex: 1, gap: 8 },
  vTitle: { fontSize: 16, fontWeight: '700', color: colors.text, lineHeight: 22 },
  meta: { flexDirection: 'row', alignItems: 'center', gap: 6 },
  miniAvatar: { width: 18, height: 18, borderRadius: 9, backgroundColor: colors.chip },
  metaText: { fontSize: 13, color: colors.textSub, fontWeight: '600', flexShrink: 1 },
  metaLight: { fontSize: 12, color: colors.textMuted },
  thumb: { width: 128, height: 72, borderRadius: 12, backgroundColor: colors.chip },
  thumbShort: { width: 72, height: 110, alignSelf: 'flex-end' },
  newBadge: {
    position: 'absolute',
    top: 6,
    left: 6,
    fontSize: 10,
    fontWeight: '900',
    color: '#fff',
    backgroundColor: '#FF5A4E',
    paddingHorizontal: 6,
    paddingVertical: 2,
    borderRadius: 6,
    overflow: 'hidden',
  },
  shortBadge: {
    position: 'absolute',
    bottom: 6,
    right: 6,
    fontSize: 10,
    fontWeight: '700',
    color: '#fff',
    backgroundColor: 'rgba(0,0,0,0.6)',
    paddingHorizontal: 5,
    paddingVertical: 2,
    borderRadius: 5,
    overflow: 'hidden',
  },
  empty: { alignItems: 'center', gap: 10, paddingVertical: 60 },
  emptyText: { fontSize: 15, color: colors.textMuted, textAlign: 'center', lineHeight: 22 },
  footer: { fontSize: 12, color: colors.textMuted, textAlign: 'center', paddingTop: 20 },
});
