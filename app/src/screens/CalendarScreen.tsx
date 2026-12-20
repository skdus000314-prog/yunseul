import React, { useState } from 'react';
import { ScrollView, StyleSheet, Text, View } from 'react-native';
import Calendar from '../components/Calendar';
import DayPanel, { DayHeader } from '../components/DayPanel';
import { Card, Est, P } from '../components/ui';
import { addDays, diffDays, pretty, today } from '../date';
import { dayInfo, lateDays, PHASE_LABEL } from '../cycle';
import { useStore } from '../store';
import { LinearGradient } from 'expo-linear-gradient';
import { C, HERO, TITLE_FONT } from '../theme';

export default function CalendarScreen() {
  const { data, model } = useStore();
  const [selected, setSelected] = useState(today());
  const t = today();
  const info = dayInfo(model, t);
  const late = lateDays(model);
  const pill = data.settings.mode === 'pill';

  let headline = '';
  if (pill) {
    headline = info.pillBreak ? '휴약기예요' : info.pillActive ? '오늘도 약 챙기기 💊' : '피임약 시작일을 설정해 주세요';
  } else if (info.period && info.cycleDay) {
    headline = `생리 ${info.cycleDay}일째`;
  } else if (late > 0) {
    headline = `예정일이 ${late}일 지났어요`;
  } else if (info.cycleDay) {
    headline = `주기 ${info.cycleDay}일째`;
  } else if (model.nextStart) {
    const dd = diffDays(t, model.nextStart);
    headline = dd === 0 ? '오늘이 생리 예정일이에요' : `생리까지 D-${dd}`;
  } else {
    headline = '첫 생리 날짜를 기록해 주세요';
  }

  // 다음 가임기 시작 찾기 (오늘부터 60일 안)
  let nextFertile: string | undefined;
  if (!pill) {
    for (let i = 0; i < 60; i++) {
      const d = addDays(t, i);
      if (dayInfo(model, d).fertile) { nextFertile = d; break; }
    }
  }

  return (
    <ScrollView contentContainerStyle={st.wrap}>
      {/* 웹 시안과 같은 머리말: 앱 이름 + 저장 위치 */}
      <View style={st.header}>
        <Text style={st.logo}>모먼트리듬</Text>
        <Text style={st.sync}>이 기기에 저장 중</Text>
      </View>
      {/* 웹 시안과 같은 연한 하늘색→분홍 그라데이션 카드 */}
      <LinearGradient colors={HERO} start={{ x: 0, y: 0 }} end={{ x: 0.6, y: 1 }} style={st.hero}>
        <Text style={st.big}>{headline}</Text>
        {!pill && model.nextStart && (
          <Text style={st.small}>
            {!info.period && late <= 0 && diffDays(t, model.nextStart) > 0 && `생리까지 D-${diffDays(t, model.nextStart)} · `}
            다음 생리 예정 {pretty(model.nextStart)} · 평균 주기 {model.avgCycle}일
            {!model.usedHistory && ' (기본값)'}
          </Text>
        )}
        {nextFertile && <Text style={st.small}>{info.fertile ? '지금 가임기예요' : `가임기 시작 ${pretty(nextFertile)}`} (추정)</Text>}
        <Text style={st.pill}>{data.myName ? `${data.myName}님, ` : ''}오늘: {PHASE_LABEL[info.phase]}</Text>
      </LinearGradient>

      {late >= 7 && (
        <Card style={{ backgroundColor: C.periodSoft }}>
          <P>생리가 일주일 이상 늦어지고 있어요. 임신 가능성이 있다면 테스트를 해 보고, 걱정되면 병원에 상담해 보세요.</P>
        </Card>
      )}

      <DayHeader date={selected} />
      <View style={{ height: 12 }} />
      <Calendar model={model} logs={data.logs} selected={selected} onSelect={setSelected} hideGlint={data.settings.hideGlint} />
      <View style={{ height: 12 }} />
      <DayPanel date={selected} hideHeader />

      <P dim>
        배란일·가임기·예정일은 평균 주기로 계산한 추정<Est />이에요. 피임이나 임신 계획의 유일한 근거로 쓰지 마세요.
      </P>
    </ScrollView>
  );
}

const st = StyleSheet.create({
  wrap: { paddingHorizontal: 16, paddingBottom: 40, backgroundColor: C.bg },
  header: { flexDirection: 'row', alignItems: 'baseline', justifyContent: 'space-between', paddingTop: 20, paddingBottom: 8 },
  logo: { fontFamily: TITLE_FONT, fontSize: 34, color: C.water },
  sync: { fontSize: 13, color: C.sub },
  hero: { borderRadius: 20, padding: 18, marginTop: 8, marginBottom: 16 },
  big: { color: C.ink, fontSize: 24, fontWeight: '700', lineHeight: 28 },
  small: { color: C.sub, fontSize: 14, marginTop: 4 },
  pill: { alignSelf: 'flex-start', fontSize: 13, color: C.ink, backgroundColor: C.bg, borderRadius: 99, overflow: 'hidden', paddingVertical: 3, paddingHorizontal: 10, marginTop: 10 },
});
