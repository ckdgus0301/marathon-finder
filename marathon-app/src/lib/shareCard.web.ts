// 완주 카드 이미지 공유 (웹앱·아이폰 홈 화면 앱)
// 휴대폰 공유 창(사진에 저장·카카오톡 등)을 열고, 공유 창이 없는 브라우저는 그림 파일로 내려받는다
import { captureRef } from 'react-native-view-shot';

type Target = Parameters<typeof captureRef>[0];
const FILE_NAME = '42195-finisher.png';

function toBlob(dataUri: string) {
  const [head, body] = dataUri.split(',');
  const type = /data:([^;]+)/.exec(head)?.[1] ?? 'image/png';
  const bin = atob(body);
  const bytes = new Uint8Array(bin.length);
  for (let i = 0; i < bin.length; i++) bytes[i] = bin.charCodeAt(i);
  return new Blob([bytes], { type });
}

function download(blob: Blob) {
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = FILE_NAME;
  a.rel = 'noopener';
  document.body.appendChild(a);
  a.click();
  a.remove();
  setTimeout(() => URL.revokeObjectURL(url), 30_000);
}

export async function shareCard(view: Target) {
  const blob = toBlob(await captureRef(view, { format: 'png', quality: 1, result: 'data-uri' }));
  const file = new File([blob], FILE_NAME, { type: 'image/png' });
  if (typeof navigator.share === 'function' && navigator.canShare?.({ files: [file] })) {
    try {
      await navigator.share({ files: [file] });
      return;
    } catch (e) {
      // 공유 창을 그냥 닫은 경우는 아무것도 하지 않는다
      if ((e as Error)?.name === 'AbortError') return;
      // 그 밖에 공유가 막히면 파일로 내려받는다
    }
  }
  download(blob);
}
