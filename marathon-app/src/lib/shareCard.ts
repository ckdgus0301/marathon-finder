// 완주 카드 이미지 공유 (휴대폰 앱). 웹앱은 shareCard.web.ts
import * as Sharing from 'expo-sharing';
import { captureRef } from 'react-native-view-shot';

type Target = Parameters<typeof captureRef>[0];

export async function shareCard(view: Target) {
  const uri = await captureRef(view, { format: 'png', quality: 1, result: 'tmpfile' });
  if (await Sharing.isAvailableAsync()) await Sharing.shareAsync(uri, { mimeType: 'image/png', dialogTitle: '완주 카드 공유' });
}
