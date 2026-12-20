// 모먼트리듬 앱: GitHub에 올린 웹 화면을 그대로 감싸서 보여줘요.
// 화면을 고치려면 web/index.html을 고쳐서 GitHub에 올리면 돼요. 앱은 다시 만들 필요가 없어요.
import * as Clipboard from 'expo-clipboard';
import * as Notifications from 'expo-notifications';
import { StatusBar } from 'expo-status-bar';
import React, { useEffect, useRef, useState } from 'react';
import { ActivityIndicator, BackHandler, Linking, Platform, Pressable, StyleSheet, Text, View } from 'react-native';
import { SafeAreaProvider, SafeAreaView } from 'react-native-safe-area-context';
import { WebView, WebViewMessageEvent, WebViewProps } from 'react-native-webview';
import type { ShouldStartLoadRequest } from 'react-native-webview/lib/WebViewTypes';

// 웹뷰 부품의 타입이 React 19와 잘 안 맞아서 쓰는 모양만 알려줘요
const Web = WebView as unknown as React.ComponentType<WebViewProps & { ref?: React.Ref<WebView> }>;

const WEB_URL = 'https://skdus000314-prog.github.io/yunseul/';
const WEB_ORIGIN = 'https://skdus000314-prog.github.io';

// 휴대폰 뒤로가기: 기록 창이 열려 있으면 닫고, 아니면 앱을 닫아요
const BACK_JS = `(function(){var c=window.__back&&window.__back();if(!c)window.ReactNativeWebView.postMessage(JSON.stringify({t:'exit'}));})();true;`;

// 웹에 "이 앱은 알림을 보낼 수 있어요"라고 알려 줘요 (화면이 뜨기 전에 넣어요)
const CAPS_JS = `window.__appCaps={notif:1};true;`;

// 앱이 켜져 있을 때 온 알림도 위에 띄워요
Notifications.setNotificationHandler({
  handleNotification: async () => ({
    shouldShowBanner: true,
    shouldShowList: true,
    shouldPlaySound: true,
    shouldSetBadge: false,
  }),
});

const CHANNEL = 'reminders';
async function ensureChannel() {
  // 안드로이드는 알림 채널이 있어야 알림 허용 창이 떠요
  if (Platform.OS === 'android') {
    await Notifications.setNotificationChannelAsync(CHANNEL, {
      name: '생리·피임약 알림',
      importance: Notifications.AndroidImportance.HIGH,
      lightColor: '#E5546B',
    });
  }
}

type Plan = { at: number; title: string; body: string }[];

// 웹이 보낸 알림 목록으로 휴대폰 예약을 통째로 새로 맞춰요
async function applyPlan(items: Plan) {
  const perm = await Notifications.getPermissionsAsync();
  await Notifications.cancelAllScheduledNotificationsAsync();
  if (!perm.granted) return;
  await ensureChannel();
  const now = Date.now();
  const list = items
    .filter(i => typeof i.at === 'number' && i.at > now + 30000 && typeof i.title === 'string')
    .sort((a, b) => a.at - b.at)
    .slice(0, 60);
  for (const i of list) {
    await Notifications.scheduleNotificationAsync({
      content: { title: i.title, body: String(i.body || '') },
      trigger: { type: Notifications.SchedulableTriggerInputTypes.DATE, date: i.at, channelId: CHANNEL },
    });
  }
}

export default function App() {
  const web = useRef<WebView>(null);
  const [failed, setFailed] = useState(false);

  useEffect(() => {
    const sub = BackHandler.addEventListener('hardwareBackPress', () => {
      web.current?.injectJavaScript(BACK_JS);
      return true;
    });
    return () => sub.remove();
  }, []);

  useEffect(() => { ensureChannel().catch(() => {}); }, []);

  // 알림 허용을 물어보고, 결과를 웹에 알려 줘요
  async function askPermission() {
    let ok = false;
    try {
      await ensureChannel();
      const cur = await Notifications.getPermissionsAsync();
      ok = cur.granted || (await Notifications.requestPermissionsAsync()).granted;
    } catch { ok = false; }
    web.current?.injectJavaScript(`window.__onNotifPerm&&window.__onNotifPerm(${ok ? 'true' : 'false'});true;`);
  }

  function onMessage(e: WebViewMessageEvent) {
    let m: { t?: string; v?: string; items?: Plan };
    try { m = JSON.parse(e.nativeEvent.data); } catch { return; }
    if (m.t === 'notifPerm') askPermission();
    if (m.t === 'notif' && Array.isArray(m.items)) applyPlan(m.items).catch(() => {});
    if (m.t === 'copy' && typeof m.v === 'string') Clipboard.setStringAsync(m.v);
    if (m.t === 'exit') BackHandler.exitApp();
  }

  return (
    <SafeAreaProvider>
      <SafeAreaView style={s.wrap} edges={['top', 'bottom']}>
        <StatusBar style="dark" />
        {failed ? (
          <View style={s.center}>
            <Text style={s.title}>화면을 불러오지 못했어요</Text>
            <Text style={s.sub}>처음 한 번은 인터넷 연결이 필요해요.{'\n'}연결을 확인하고 다시 시도해 주세요.</Text>
            <Pressable style={s.btn} onPress={() => { setFailed(false); }}>
              <Text style={s.btnText}>다시 시도</Text>
            </Pressable>
          </View>
        ) : (
          <Web
            ref={web}
            source={{ uri: WEB_URL }}
            injectedJavaScriptBeforeContentLoaded={CAPS_JS}
            style={s.wrap}
            domStorageEnabled
            javaScriptEnabled
            cacheEnabled
            startInLoadingState
            renderLoading={() => (
              <View style={[StyleSheet.absoluteFill, s.center]}>
                <ActivityIndicator color="#2D5F8A" />
              </View>
            )}
            onMessage={onMessage}
            onError={() => setFailed(true)}
            // 웹 밖의 링크는 휴대폰 브라우저로 열어요
            onShouldStartLoadWithRequest={(req: ShouldStartLoadRequest) => {
              if (req.url.startsWith(WEB_ORIGIN) || req.url.startsWith('about:') || req.url.startsWith('data:') || req.url.startsWith('blob:')) return true;
              Linking.openURL(req.url).catch(() => {});
              return false;
            }}
            setSupportMultipleWindows={false}
            overScrollMode="never"
            // 화면이 갑자기 꺼지면 다시 불러와요
            onContentProcessDidTerminate={() => web.current?.reload()}
            onRenderProcessGone={() => web.current?.reload()}
          />
        )}
      </SafeAreaView>
    </SafeAreaProvider>
  );
}

const s = StyleSheet.create({
  wrap: { flex: 1, backgroundColor: '#FFFFFF' },
  center: { flex: 1, alignItems: 'center', justifyContent: 'center', padding: 24, backgroundColor: '#FFFFFF' },
  title: { fontSize: 18, fontWeight: '700', color: '#1D2433', marginBottom: 8 },
  sub: { fontSize: 14, color: '#6B7385', textAlign: 'center', lineHeight: 21, marginBottom: 16 },
  btn: { backgroundColor: '#E5546B', borderRadius: 12, paddingHorizontal: 18, minHeight: 44, justifyContent: 'center' },
  btnText: { color: '#FFFFFF', fontWeight: '700', fontSize: 15 },
});
