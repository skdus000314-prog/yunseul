import React, { useState } from 'react';
import { Alert, ScrollView, StyleSheet, Switch, Text, View } from 'react-native';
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

  // 내 주기 요약: 주기 간격이 3번 이상(생리 시작 4번, 약 3개월) 쌓이면 정리해서 보여 줘요
  const range = (a: number[]) => {
    const lo = Math.min(...a);
    const hi = Math.max(...a);
    return lo === hi ? `${lo}일` : `${lo}~${hi}일`;
  };
  const gaps = model.recentGaps;
  const lens = model.recentLengths;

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
        <H>내 주기</H>
        {st.mode === 'pill' ? (
          <P dim>피임약 복용 중에는 생리 주기를 계산하지 않아요.</P>
        ) : gaps.length >= 3 ? (
          <>
            <View style={ss.avgRow}>
              <View style={ss.avgBox}>
                <Text style={ss.avgLabel}>평균 주기</Text>
                <Text style={ss.avgNum}>{model.avgCycle}일</Text>
                <Text style={ss.avgLabel}>{range(gaps)} · 최근 {gaps.length}번</Text>
              </View>
              <View style={ss.avgBox}>
                <Text style={ss.avgLabel}>평균 생리 기간</Text>
                <Text style={ss.avgNum}>{lens.length ? `${model.avgPeriod}일` : '–'}</Text>
                <Text style={ss.avgLabel}>{lens.length ? `${range(lens)} · 최근 ${lens.length}번` : '‘생리 끝’을 기록하면 계산돼요'}</Text>
              </View>
            </View>
            <P dim>내 기록으로 계산한 값이에요. 예측에는 아래 기본값 대신 이 값을 써요.</P>
          </>
        ) : model.actualCount > 0 ? (
          <P dim>
            생리 시작일을 4번(약 3개월) 기록하면 평균 주기와 평균 생리 기간을 정리해서 보여 드려요. 지금 {model.actualCount}번 기록했어요.
            {model.usedHistory ? ` 지금은 평균 ${model.avgCycle}일 주기로 예측하고 있어요.` : ' 지금은 아래 기본값으로 예측하고 있어요.'}
          </P>
        ) : (
          <P dim>아직 생리 기록이 없어요. 생리 시작일을 4번(약 3개월) 기록하면 평균 주기와 평균 생리 기간을 정리해서 보여 드려요.</P>
        )}
      </Card>

      <Card>
        <H>주기 기본값</H>
        <Stepper label="평균 주기" value={st.cycleLength} min={20} max={45} onChange={(cycleLength) => setSettings({ cycleLength })} />
        <Stepper label="생리 기간" value={st.periodLength} min={2} max={10} onChange={(periodLength) => setSettings({ periodLength })} />
        <P dim>
          기록이 부족할 때 쓰는 값이에요. 생리 시작일이 2번 이상이면 주기를, ‘생리 끝’을 기록하면 생리 기간을 내 기록 평균으로 계산해요.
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
  avgRow: { flexDirection: 'row', gap: 8, marginBottom: 8 },
  avgBox: { flex: 1, backgroundColor: C.bg, borderRadius: 12, padding: 12, gap: 2 },
  avgLabel: { fontSize: 13, color: C.sub },
  avgNum: { fontSize: 24, fontWeight: '700', color: C.ink },
});
