import React, { useState } from 'react';
import { ScrollView, StyleSheet, Text, View } from 'react-native';
import Calendar from '../components/Calendar';
import { Btn, Card, Chip, Field, H, P, Stepper } from '../components/ui';
import { buildModel } from '../cycle';
import { pretty, today } from '../date';
import { useStore } from '../store';
import { C, TITLE_FONT } from '../theme';
import { DateStr, Mode } from '../types';
import { PILL_TYPES } from './SettingsScreen';

export default function Onboarding() {
  const { update } = useStore();
  const [name, setName] = useState('');
  const [mode, setMode] = useState<Mode>('natural');
  const [last, setLast] = useState<DateStr | undefined>();
  const [cycle, setCycle] = useState(28);
  const [len, setLen] = useState(5);
  const [pillType, setPillType] = useState(0);

  const preview = buildModel({ mode: 'natural', cycleLength: cycle, periodLength: len, lutealLength: 14, periods: last ? [{ start: last }] : [] });

  const finish = () =>
    update((d) => ({
      ...d,
      onboarded: true,
      myName: name.trim(),
      periods: last ? [{ start: last }] : [],
      settings: {
        ...d.settings,
        mode,
        cycleLength: cycle,
        periodLength: len,
        pill: mode === 'pill'
          ? { packStart: today(), activeDays: PILL_TYPES[pillType].activeDays, breakDays: PILL_TYPES[pillType].breakDays }
          : undefined,
      },
    }));

  return (
    <ScrollView contentContainerStyle={st.wrap}>
      <Text style={st.logo}>모먼트리듬 ✦</Text>
      <P dim>순간순간 달라지는 내 몸의 리듬을 가볍게 기록해요.</P>
      <View style={{ height: 16 }} />

      <Card>
        <Field label="이름 또는 별명" placeholder="예: 몽글" value={name} onChangeText={setName} />
        <H>어떻게 쓸까요?</H>
        <View style={st.row}>
          <Chip label="자연 주기" on={mode === 'natural'} onPress={() => setMode('natural')} />
          <Chip label="피임약 복용 중" color={C.pill} on={mode === 'pill'} onPress={() => setMode('pill')} />
        </View>
        {mode === 'pill' && (
          <>
            <P dim>복용 방식 (오늘을 이번 팩 시작일로 저장해요. 설정에서 바꿀 수 있어요.)</P>
            <View style={[st.row, { marginTop: 6 }]}>
              {PILL_TYPES.map((t, i) => (
                <Chip key={t.label} label={t.label} color={C.pill} on={pillType === i} onPress={() => setPillType(i)} />
              ))}
            </View>
          </>
        )}
      </Card>

      <Card>
        <H>마지막 생리 시작일을 눌러 주세요</H>
        <Calendar model={preview} selected={last} onSelect={(d) => d <= today() && setLast(d)} />
        <P dim>{last ? `선택: ${pretty(last)}` : '모르면 건너뛰고 나중에 달력에서 기록해도 돼요.'}</P>
      </Card>

      <Card>
        <Stepper label="평소 주기" value={cycle} min={20} max={45} onChange={setCycle} />
        <Stepper label="생리 기간" value={len} min={2} max={10} onChange={setLen} />
        <P dim>잘 모르면 그대로 두세요. 기록이 쌓이면 자동으로 맞춰져요.</P>
      </Card>

      <Btn title="시작하기" onPress={finish} />
    </ScrollView>
  );
}

const st = StyleSheet.create({
  wrap: { padding: 20, paddingBottom: 48 },
  logo: { fontFamily: TITLE_FONT, fontSize: 34, color: C.water, marginTop: 12 },
  row: { flexDirection: 'row', flexWrap: 'wrap', gap: 4, marginBottom: 6 },
});
