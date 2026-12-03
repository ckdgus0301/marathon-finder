// 새 영상 알림: 4개 채널의 피드를 주기적으로 확인해 처음 보는 영상이면 휴대폰 알림을 띄운다.
// - 앱이 켜져 있을 때: 10분마다 확인
// - 앱이 꺼져 있을 때: 백그라운드 작업(안드로이드는 최소 15분 간격, 실제 실행 시점은 OS가 정함)
import * as BackgroundTask from 'expo-background-task';
import * as Notifications from 'expo-notifications';
import Storage from 'expo-sqlite/kv-store';
import * as TaskManager from 'expo-task-manager';
import { Platform } from 'react-native';
import { YOUTUBERS } from '@/data/youtubers';
import { fetchAllVideos, saveVideos, type Video } from '@/lib/videos';

const TASK = 'youtube-new-videos';
const KNOWN = 'videos:known:v1';
const ON = 'videoAlerts:on';
const CHANNEL_NAME = Object.fromEntries(YOUTUBERS.map((y) => [y.id, y.name]));

try {
  Notifications.setNotificationHandler({
    handleNotification: async () => ({
      shouldShowBanner: true,
      shouldShowList: true,
      shouldPlaySound: true,
      shouldSetBadge: false,
    }),
  });
} catch {
  // 알림 모듈을 못 쓰는 환경 — 앱은 계속 실행
}

export const alertsOn = () => {
  try {
    return Storage.getItemSync(ON) !== '0';
  } catch {
    return true;
  }
};

/** 새 영상을 찾아 알림 (처음 실행 때는 기존 영상을 '본 것'으로만 기록) */
export async function checkAndNotify(videos?: Video[]): Promise<number> {
  const list = videos ?? (await fetchAllVideos());
  if (!list.length) return 0;
  if (!videos) saveVideos(list);
  let known: string[] | null = null;
  try {
    const s = Storage.getItemSync(KNOWN);
    known = s ? JSON.parse(s) : null;
  } catch {
    known = null;
  }
  const fresh = known ? list.filter((v) => !known!.includes(v.id)) : [];
  try {
    Storage.setItemSync(KNOWN, JSON.stringify(list.map((v) => v.id).slice(0, 300)));
  } catch {
    // 무시
  }
  if (!fresh.length || !alertsOn()) return fresh.length;

  // 하루 이상 지난 영상(피드에 늦게 잡힌 것)은 알리지 않음
  const recent = fresh.filter((v) => Date.now() - new Date(v.published).getTime() < 2 * 86400e3);
  for (const v of recent.slice(0, 4)) {
    await Notifications.scheduleNotificationAsync({
      content: {
        title: `${CHANNEL_NAME[v.channelId] ?? '유튜버'} 새 영상`,
        body: v.title,
        data: { url: `https://www.youtube.com/watch?v=${v.id}` },
      },
      trigger: Platform.OS === 'android' ? { channelId: 'videos' } : null,
    });
  }
  return fresh.length;
}

try {
  TaskManager.defineTask(TASK, async () => {
    try {
      await checkAndNotify();
      return BackgroundTask.BackgroundTaskResult.Success;
    } catch {
      return BackgroundTask.BackgroundTaskResult.Failed;
    }
  });
} catch {
  // 백그라운드 작업을 못 쓰는 환경 — 앱이 켜져 있을 때만 확인
}

/** 알림 켜기: 권한 요청 + 백그라운드 확인 등록. 성공 여부 반환 */
export async function enableAlerts(): Promise<boolean> {
  try {
    return await enableAlertsInner();
  } catch {
    return false;
  }
}

async function enableAlertsInner(): Promise<boolean> {
  if (Platform.OS === 'android') {
    await Notifications.setNotificationChannelAsync('videos', {
      name: '새 영상 알림',
      importance: Notifications.AndroidImportance.HIGH,
    });
  }
  let { status } = await Notifications.getPermissionsAsync();
  if (status !== 'granted') status = (await Notifications.requestPermissionsAsync()).status;
  if (status !== 'granted') return false;
  try {
    Storage.setItemSync(ON, '1');
  } catch {
    // 무시
  }
  try {
    if (!(await TaskManager.isTaskRegisteredAsync(TASK))) {
      await BackgroundTask.registerTaskAsync(TASK, { minimumInterval: 15 });
    }
  } catch {
    // Expo Go 등 백그라운드 작업을 못 쓰는 환경: 앱이 켜져 있을 때만 확인
  }
  return true;
}

export async function disableAlerts() {
  try {
    Storage.setItemSync(ON, '0');
  } catch {
    // 무시
  }
  try {
    if (await TaskManager.isTaskRegisteredAsync(TASK)) await BackgroundTask.unregisterTaskAsync(TASK);
  } catch {
    // 무시
  }
}
