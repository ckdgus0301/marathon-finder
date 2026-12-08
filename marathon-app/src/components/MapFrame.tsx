// 지도 틀: 휴대폰 앱은 WebView로 지도 HTML을 띄운다 (웹은 MapFrame.web.tsx의 iframe)
import { forwardRef } from 'react';
import { WebView as RNWebView } from 'react-native-webview';

const WebView = RNWebView as any;

export type MapFrameHandle = { injectJavaScript: (js: string) => void };

type Props = {
  html: string;
  style?: object;
  userAgent?: string;
  onMessage: (data: string) => void;
};

export const MapFrame = forwardRef<MapFrameHandle, Props>(function MapFrame({ html, style, userAgent, onMessage }, ref) {
  return (
    <WebView
      ref={ref}
      source={{ html, baseUrl: 'https://marathonfinder.app/' }}
      originWhitelist={['*']}
      style={style}
      onMessage={(e: { nativeEvent: { data: string } }) => onMessage(e.nativeEvent.data)}
      setSupportMultipleWindows={false}
      userAgent={userAgent}
    />
  );
});
