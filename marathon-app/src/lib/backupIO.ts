// 백업 파일 저장·열기 (휴대폰 앱). 웹앱은 backupIO.web.ts
import { File, Paths } from 'expo-file-system';
import * as Sharing from 'expo-sharing';

/** 백업 파일을 만들고 공유 창(드라이브·카카오톡 나와의 채팅 등)을 연다 */
export async function saveBackupFile(name: string, text: string): Promise<'shared' | 'unavailable' | 'downloaded' | 'cancelled'> {
  const file = new File(Paths.cache, name);
  if (file.exists) file.delete();
  file.create();
  await file.write(text);
  if (!(await Sharing.isAvailableAsync())) return 'unavailable';
  await Sharing.shareAsync(file.uri, { mimeType: 'application/json', dialogTitle: '백업 파일 저장', UTI: 'public.json' });
  return 'shared';
}

/** 파일 선택 창에서 백업 파일을 골라 내용을 읽는다 (취소하면 null) */
export async function pickBackupFile(): Promise<string | null> {
  const picked = await File.pickFileAsync({});
  if (picked.canceled || !picked.result) return null;
  return picked.result.text();
}
