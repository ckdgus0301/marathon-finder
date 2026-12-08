import { Ionicons } from '@expo/vector-icons';
import { useState } from 'react';
import { Alert, Linking, Platform, Pressable, ScrollView, StyleSheet, Switch, Text, View } from 'react-native';
import { getSources, RECORD_SITES, useRaceData } from '@/data/races';
import { applyBackup, backupFileName, describeBackup, makeBackup, parseBackup } from '@/lib/backup';
import { checkUpdateManually, currentVersion } from '@/lib/appUpdate';
import { pickBackupFile, saveBackupFile } from '@/lib/backupIO';
import { useFavorites } from '@/lib/favorites';
import { alertPermission, alertSettings, type AlertSettings, syncRaceAlerts } from '@/lib/raceAlerts';
import { refreshRaces } from '@/lib/sync';
import { colors, shadow } from '@/lib/theme';

function Toggle({ label, sub, value, onChange, disabled }: { label: string; sub?: string; value: boolean; onChange: (v: boolean) => void; disabled?: boolean }) {
  return (
    <View style={[st.row, disabled && { opacity: 0.4 }]}>
      <View style={{ flex: 1 }}>
        <Text style={st.rowText}>{label}</Text>
        {sub && <Text style={st.rowSub}>{sub}</Text>}
      </View>
      <Switch value={value} onValueChange={onChange} disabled={disabled} trackColor={{ true: colors.brand }} />
    </View>
  );
}

export default function SettingsScreen() {
  const updated = useRaceData();
  const favorites = useFavorites();
  const s = alertSettings.use();
  const [msg, setMsg] = useState('');
  const [alertMsg, setAlertMsg] = useState('');
  const [backupMsg, setBackupMsg] = useState('');
  const [updMsg, setUpdMsg] = useState('');

  const exportBackup = async () => {
    try {
      const b = makeBackup();
      const r = await saveBackupFile(backupFileName(b), JSON.stringify(b));
      if (r === 'downloaded') setBackupMsg(`백업 파일을 내려받았어요 (${describeBackup(b)})`);
      else if (r === 'shared') setBackupMsg(`백업 파일을 만들었어요 (${describeBackup(b)})`);
      else if (r === 'unavailable') setBackupMsg('이 기기에서는 파일 공유를 쓸 수 없어요');
    } catch {
      setBackupMsg('백업 파일을 만들지 못했어요');
    }
  };

  const importBackup = async () => {
    let text: string | null;
    try {
      text = await pickBackupFile();
    } catch {
      setBackupMsg('파일을 열지 못했어요');
      return;
    }
    if (!text) return;
    const b = parseBackup(text);
    if (!b) {
      setBackupMsg('42.195 백업 파일이 아니에요. 이 앱에서 만든 백업 파일을 골라 주세요.');
      return;
    }
    Alert.alert(
      '백업 불러오기',
      `${b.at} 백업 · ${describeBackup(b)}\n\n지금 내용에 합쳐서 불러올까요? 같은 기록은 백업 내용으로, 훈련 계획은 백업 것으로 바뀌어요.`,
      [
        { text: '취소', style: 'cancel' },
        {
          text: '불러오기',
          onPress: () => {
            applyBackup(b);
            setBackupMsg(`불러왔어요: ${describeBackup(b)}`);
          },
        },
      ],
    );
  };

  const change = async (patch: Partial<AlertSettings>) => {
    const next = { ...s, ...patch };
    if (patch.on && !(await alertPermission(true))) {
      setAlertMsg(
        Platform.OS === 'web'
          ? '웹앱(아이폰 홈 화면 앱)에서는 대회 알림을 쓸 수 없어요. 안드로이드 앱에서 이용해 주세요.'
          : '휴대폰 설정에서 이 앱의 알림을 허용해 주세요.',
      );
      return;
    }
    alertSettings.set(next);
    const n = await syncRaceAlerts(favorites);
    setAlertMsg(n < 0 ? '휴대폰 설정에서 이 앱의 알림을 허용해 주세요.' : next.on ? `알림 ${n}개 예약됨` : '알림을 껐어요');
  };

  return (
    <ScrollView contentContainerStyle={st.container}>
      <Text style={st.head}>관심 대회 알림</Text>
      {Platform.OS === 'web' ? (
        // 웹앱(아이폰 홈 화면 앱)은 휴대폰 알림을 보낼 수 없다
        <View style={st.card}>
          <View style={st.row}>
            <Ionicons name="notifications-off-outline" size={22} color={colors.textMuted} />
            <View style={{ flex: 1 }}>
              <Text style={st.rowText}>웹앱에서는 휴대폰 알림이 오지 않아요</Text>
              <Text style={st.rowSub}>관심 대회의 접수 일정은 ‘내 러닝 → 관심 대회’에서 확인하세요.</Text>
            </View>
          </View>
        </View>
      ) : (
        <>
          <View style={st.card}>
            <Toggle label="대회 알림 받기" sub={alertMsg || '관심 대회(♡)에 대해서만 알려 드려요'} value={s.on} onChange={(v) => change({ on: v })} />
            <Toggle label="접수 시작" sub="시작 전날 저녁 8시 + 당일 아침 9시" value={s.regStart} onChange={(v) => change({ regStart: v })} disabled={!s.on} />
            <Toggle
              label="접수 10분 전·정각"
              sub="접수 시각을 아는 대회만 (대회 정보에서 시각 설정)"
              value={s.regExact !== false}
              onChange={(v) => change({ regExact: v })}
              disabled={!s.on || !s.regStart}
            />
            <Toggle label="접수 마감" sub="마감 전날 저녁 8시" value={s.regEnd} onChange={(v) => change({ regEnd: v })} disabled={!s.on} />
            <Toggle label="대회 전날 준비물" sub="대회 전날 저녁 7시" value={s.raceEve} onChange={(v) => change({ raceEve: v })} disabled={!s.on} />
          </View>
          <Text style={st.note}>
            접수 기간이 확인된 국내 대회만 접수 알림이 가요. 주최 측이 일정을 바꾸면 매일 갱신되는 일정에 맞춰 알림도 다시 맞춰져요.
          </Text>
        </>
      )}

      <Text style={st.head}>백업·기기 이전</Text>
      <View style={st.card}>
        <Pressable style={st.row} onPress={exportBackup}>
          <Ionicons name="cloud-upload-outline" size={22} color={colors.brand} />
          <View style={{ flex: 1 }}>
            <Text style={st.rowText}>백업 파일 만들기</Text>
            <Text style={st.rowSub}>관심 대회·기록·훈련 계획을 파일 하나로 저장해요</Text>
          </View>
        </Pressable>
        <Pressable style={st.row} onPress={importBackup}>
          <Ionicons name="cloud-download-outline" size={22} color={colors.brand} />
          <View style={{ flex: 1 }}>
            <Text style={st.rowText}>백업 파일 불러오기</Text>
            <Text style={st.rowSub}>새 휴대폰이나 아이폰 웹앱에서 백업 파일을 고르면 그대로 옮겨져요</Text>
          </View>
        </Pressable>
      </View>
      <Text style={st.note}>
        {backupMsg ||
          '백업 파일은 카카오톡 나와의 채팅, 구글 드라이브, 아이폰 파일 앱 등 원하는 곳에 보관하세요. 앱이 파일을 어디로 보내지 않아요.'}
      </Text>

      <Text style={st.head}>앱 버전</Text>
      <View style={st.card}>
        <Pressable
          style={st.row}
          onPress={async () => {
            setUpdMsg('확인 중…');
            setUpdMsg(await checkUpdateManually());
          }}
        >
          <Ionicons name="sparkles-outline" size={22} color={colors.brand} />
          <View style={{ flex: 1 }}>
            <Text style={st.rowText}>업데이트 확인</Text>
            <Text style={st.rowSub}>
              지금 v{currentVersion()}
              {updMsg ? ` · ${updMsg}` : ''}
            </Text>
          </View>
        </Pressable>
      </View>
      <Text style={st.note}>
        {Platform.OS === 'web'
          ? '웹앱은 열 때마다 자동으로 최신 버전이 돼요.'
          : '새 버전이 나오면 앱을 켤 때 알려 드려요. 앱을 지우지 말고 받은 파일을 그대로 설치하면 덮어쓰기 업데이트돼서 관심 대회·기록·훈련 계획이 그대로 남아요.'}
      </Text>

      <Text style={st.head}>대회 정보</Text>
      <View style={st.card}>
        <Pressable
          style={st.row}
          onPress={async () => {
            setMsg('확인 중…');
            const r = await refreshRaces();
            setMsg(r === 'updated' ? '최신 일정으로 바꿨어요' : r === 'same' ? '이미 최신이에요' : '인터넷 연결을 확인해 주세요');
          }}
        >
          <Ionicons name="refresh" size={22} color={colors.brand} />
          <View style={{ flex: 1 }}>
            <Text style={st.rowText}>대회 일정 새로고침</Text>
            <Text style={st.rowSub}>
              최종 갱신 {updated}
              {msg ? ` · ${msg}` : ''}
            </Text>
          </View>
        </Pressable>
        {RECORD_SITES.map((x) => (
          <Pressable key={x.name} style={st.row} onPress={() => Linking.openURL(x.url)}>
            <Ionicons name="stopwatch-outline" size={22} color={colors.brand} />
            <Text style={[st.rowText, { flex: 1 }]}>{x.name} 기록 조회</Text>
            <Ionicons name="open-outline" size={18} color={colors.textMuted} />
          </Pressable>
        ))}
        <Pressable style={st.row} onPress={() => Linking.openURL('https://github.com/ckdgus0301/marathon-finder-data/issues')}>
          <Ionicons name="chatbox-ellipses-outline" size={22} color={colors.brand} />
          <View style={{ flex: 1 }}>
            <Text style={st.rowText}>정보 수정·삭제 요청</Text>
            <Text style={st.rowSub}>잘못된 일정이나 출처 문의를 남겨 주세요</Text>
          </View>
          <Ionicons name="open-outline" size={18} color={colors.textMuted} />
        </Pressable>
      </View>
      <Text style={st.note}>
        대회 일정은 매일 아침 여러 일정 사이트를 모아 자동으로 갱신돼요. 일정·접수·참가비는 바뀔 수 있으니 참가 전 반드시 주최 측 공식
        홈페이지에서 확인하세요.{'\n\n'}대회 정보 출처: {getSources().map((x) => x.name).join(' · ')}
        {'\n'}지도 © OpenStreetMap contributors · 날씨 데이터 Open-Meteo.com (CC BY 4.0) · 영상의 저작권은 각 유튜브 채널에 있어요.
        {'\n\n'}이 앱은 개인이 만든 비상업 앱이에요. 광고나 유료 기능이 없고, 회원가입·로그인이 없어요.{'\n'}관심 대회·기록·훈련 계획은 이 휴대폰에만 저장되고 어디로도 보내지 않아요. 위치·연락처·사진·카메라 권한도 쓰지 않아요.{'\n'}대회 신청 화면에서 입력하는 이름·연락처·결제 정보는 앱을 거치지 않고 해당 대회 접수 사이트로 바로 전달돼요.
        {'\n'}앱 버전 v{currentVersion()}
      </Text>
    </ScrollView>
  );
}

const st = StyleSheet.create({
  container: { padding: 16, gap: 10, paddingBottom: 40 },
  head: { fontSize: 14, fontWeight: '800', color: colors.textSub, marginTop: 8, marginLeft: 4 },
  card: { backgroundColor: colors.card, borderRadius: 18, paddingVertical: 4, ...shadow },
  row: { flexDirection: 'row', alignItems: 'center', gap: 12, paddingHorizontal: 18, paddingVertical: 14 },
  rowText: { fontSize: 16, fontWeight: '600', color: colors.text },
  rowSub: { fontSize: 12, color: colors.textMuted, marginTop: 2 },
  note: { fontSize: 12, color: colors.textMuted, lineHeight: 18, paddingHorizontal: 4 },
});
