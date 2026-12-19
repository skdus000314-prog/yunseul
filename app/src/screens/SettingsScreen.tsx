import React, { useState } from 'react';
import { Alert, ScrollView, StyleSheet, Switch, View } from 'react-native';
import Calendar from '../components/Calendar';
import { Btn, Card, Chip, Field, H, P, Stepper } from '../components/ui';
import { pretty, today } from '../date';
import { useStore } from '../store';
import { C } from '../theme';

export const PILL_TYPES = [
  { label: '21일 + 휴약 7일', activeDays: 21, breakDays: 7 },
  { label: '24일 + 위약 4일', activeDays: 24, breakDays: 4 },
  { label: '28일 연속', activeDays: 28, breakDays: 0 },
];

export default function SettingsScreen() {
  const { data, model, update, setSettings, resetAll } = useStore();
  const st = data.settings;
  const [pickPack, setPickPack] = useState(false);

  const pill = st.pill ?? { packStart: today(), activeDays: 21, breakDays: 7 };

  return (
    <ScrollView contentContainerStyle={ss.wrap}>
      <Card>
        <H>내 정보</H>
        <Field label="이름 (연인에게 보이는 이름)" value={data.myName} onChangeText={(myName) => update((d) => ({ ...d, myName }))} placeholder="예: 몽글" />
      </Card>

      <Card>
        <H>모드</H>
        <View style={ss.row}>
          <Chip label="자연 주기" on={st.mode === 'natural'} onPress={() => setSettings({ mode: 'natural' })} />
          <Chip label="피임약 복용" color={C.pill} on={st.mode === 'pill'} onPress={() => setSettings({ mode: 'pill', pill })} />
        </View>
        <P dim>
          피임약 모드에서는 배란일·가임기 대신 복용 체크와 휴약기를 보여줘요.
        </P>
      </Card>

      {st.mode === 'pill' && (
        <Card>
          <H>피임약 설정</H>
          <View style={ss.row}>
            {PILL_TYPES.map((t) => (
              <Chip key={t.label} label={t.label} color={C.pill}
                on={pill.activeDays === t.activeDays && pill.breakDays === t.breakDays}
                onPress={() => setSettings({ pill: { ...pill, activeDays: t.activeDays, breakDays: t.breakDays } })} />
            ))}
          </View>
          <P>지금 팩 시작일: {pretty(pill.packStart)}</P>
          <View style={[ss.row, { marginTop: 8 }]}>
            <Btn small kind="ghost" title="오늘 새 팩 시작" onPress={() => setSettings({ pill: { ...pill, packStart: today() } })} />
            <Btn small kind="ghost" title={pickPack ? '달력 닫기' : '달력에서 고르기'} onPress={() => setPickPack(!pickPack)} />
          </View>
          {pickPack && (
            <View style={{ marginTop: 10 }}>
              <Calendar model={model} selected={pill.packStart}
                onSelect={(d) => { setSettings({ pill: { ...pill, packStart: d } }); setPickPack(false); }} />
            </View>
          )}
        </Card>
      )}

      <Card>
        <H>주기 기본값</H>
        <Stepper label="평균 주기" value={st.cycleLength} min={20} max={45} onChange={(cycleLength) => setSettings({ cycleLength })} />
        <Stepper label="생리 기간" value={st.periodLength} min={2} max={10} onChange={(periodLength) => setSettings({ periodLength })} />
        <P dim>
          생리 기록이 2번 이상 쌓이면 실제 기록 평균(현재 {model.avgCycle}일{model.usedHistory ? ', 기록 기준' : ', 기본값'})으로 자동 계산해요.
        </P>
      </Card>

      <Card>
        <H>개인정보</H>
        <View style={ss.switchRow}>
          <P>달력에서 ♥ 표시 숨기기</P>
          <Switch value={st.hideGlint} onValueChange={(hideGlint) => setSettings({ hideGlint })} trackColor={{ true: C.water }} />
        </View>
        <P dim>♡는 성관계한 날을 기록하는 표시예요. 이 설명은 설정에만 보여요.</P>
        <P dim>모든 기록은 이 휴대폰 안에만 저장돼요. 앱을 지우면 기록도 사라져요.</P>
      </Card>

      <Btn
        kind="danger"
        title="모든 기록 지우기"
        onPress={() =>
          Alert.alert('모든 기록을 지울까요?', '되돌릴 수 없어요.', [
            { text: '취소', style: 'cancel' },
            { text: '지우기', style: 'destructive', onPress: resetAll },
          ])
        }
      />
    </ScrollView>
  );
}

const ss = StyleSheet.create({
  wrap: { padding: 16, paddingBottom: 40 },
  row: { flexDirection: 'row', flexWrap: 'wrap', gap: 4 },
  switchRow: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', marginBottom: 8 },
});
