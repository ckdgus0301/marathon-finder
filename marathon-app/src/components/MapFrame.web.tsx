// 지도 틀(웹): 같은 지도 HTML을 iframe에 띄우고, 앱과 지도가 메시지를 주고받게 한다
import { createElement, forwardRef, useEffect, useImperativeHandle, useMemo, useRef } from 'react';
import { View } from 'react-native';

export type MapFrameHandle = { injectJavaScript: (js: string) => void };

type Props = {
  html: string;
  style?: object;
  userAgent?: string;
  onMessage: (data: string) => void;
};

// 지도 HTML은 앱 WebView의 window.ReactNativeWebView.postMessage로 보내므로, iframe에서는 부모 창으로 넘겨 준다
const SHIM =
  '<script>window.ReactNativeWebView={postMessage:function(m){parent.postMessage({__map:1,data:m},"*")}};' +
  'window.addEventListener("message",function(e){if(e.source===parent&&e.data&&e.data.__mapjs){try{(0,eval)(e.data.__mapjs)}catch(err){}}});</script>';

export const MapFrame = forwardRef<MapFrameHandle, Props>(function MapFrame({ html, style, onMessage }, ref) {
  const frame = useRef<HTMLIFrameElement | null>(null);
  const handler = useRef(onMessage);
  handler.current = onMessage;

  const srcDoc = useMemo(() => html.replace('<head>', `<head>${SHIM}`), [html]);

  useImperativeHandle(ref, () => ({
    injectJavaScript: (js: string) => frame.current?.contentWindow?.postMessage({ __mapjs: js }, '*'),
  }));

  useEffect(() => {
    const listen = (e: MessageEvent) => {
      if (e.source !== frame.current?.contentWindow) return;
      if (e.data && e.data.__map === 1 && typeof e.data.data === 'string') handler.current(e.data.data);
    };
    window.addEventListener('message', listen);
    return () => window.removeEventListener('message', listen);
  }, []);

  return (
    <View style={style}>
      {createElement('iframe', {
        ref: frame,
        srcDoc,
        title: '대회 지도',
        style: { border: 0, width: '100%', height: '100%', display: 'block' },
      })}
    </View>
  );
});
