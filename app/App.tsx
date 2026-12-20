import { StatusBar } from 'expo-status-bar';
import React, { useState } from 'react';
import { ActivityIndicator, Pressable, StyleSheet, Text, View } from 'react-native';
import { SafeAreaProvider, SafeAreaView } from 'react-native-safe-area-context';
import CalendarScreen from './src/screens/CalendarScreen';
import Onboarding from './src/screens/Onboarding';
import SettingsScreen from './src/screens/SettingsScreen';
import ShareScreen from './src/screens/ShareScreen';
import { useFonts, GowunDodum_400Regular } from '@expo-google-fonts/gowun-dodum';
import { StoreProvider, useStore } from './src/store';
import { C } from './src/theme';

type Tab = 'calendar' | 'share' | 'settings';
const TABS: { key: Tab; label: string; icon: string }[] = [
  { key: 'calendar', label: '달력', icon: '◐' },
  { key: 'share', label: '공유', icon: '⇄' },
  { key: 'settings', label: '설정', icon: '⚙︎' },
];

function Main() {
  const { ready, data } = useStore();
  const [tab, setTab] = useState<Tab>('calendar');
  const [fontsLoaded] = useFonts({ GowunDodum_400Regular });

  if (!ready || !fontsLoaded) return <ActivityIndicator style={{ flex: 1 }} color={C.water} />;
  if (!data.onboarded) return <Onboarding />;

  return (
    <View style={{ flex: 1 }}>
      <View style={{ flex: 1 }}>
        {tab === 'calendar' && <CalendarScreen />}
        {tab === 'share' && <ShareScreen />}
        {tab === 'settings' && <SettingsScreen />}
      </View>
      <View style={s.tabbar}>
        {TABS.map((t) => (
          <Pressable key={t.key} style={s.tab} onPress={() => setTab(t.key)}>
            <Text style={[s.icon, tab === t.key && { color: C.water }]}>{t.icon}</Text>
            <Text style={[s.label, tab === t.key && { color: C.water, fontWeight: '700' }]}>{t.label}</Text>
          </Pressable>
        ))}
      </View>
    </View>
  );
}

export default function App() {
  return (
    <SafeAreaProvider>
      <StoreProvider>
        <SafeAreaView style={{ flex: 1, backgroundColor: C.bg }} edges={['top', 'bottom']}>
          <StatusBar style="dark" />
          <Main />
        </SafeAreaView>
      </StoreProvider>
    </SafeAreaProvider>
  );
}

const s = StyleSheet.create({
  tabbar: { flexDirection: 'row', borderTopWidth: 1, borderTopColor: C.line, backgroundColor: C.bg, paddingVertical: 6 },
  tab: { flex: 1, alignItems: 'center', paddingVertical: 4 },
  icon: { fontSize: 20, color: C.sub },
  label: { fontSize: 13, color: C.sub, marginTop: 2, fontWeight: '500' },
});
