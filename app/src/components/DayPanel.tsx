import React from 'react';
import { StyleSheet, Text, View } from 'react-native';
import { dayInfo, PHASE_LABEL, pregnancyChance, testDate } from '../cycle';
import { diffDays, pretty, today } from '../date';
import { useStore } from '../store';
import { groupsForPhase } from '../symptoms';
import { C } from '../theme';
import { DateStr, Flow } from '../types';
import { Btn, Card, Chip, Est, Field, H, P } from './ui';

const FLOW: { key: Flow; label: string }[] = [
  { key: 'light', label: '적음' },
  { key: 'medium', label: '보통' },
  { key: 'heavy', label: '많음' },
];

/** 고른 날짜와 그날 상태(생리 기간, 주기 n일째) — 달력 위에 보여요 */
export function DayHeader({ date }: { date: DateStr }) {
  const { data, model } = useStore();
  const info = dayInfo(model, date);
  const pill = data.settings.mode === 'pill';
  return (
    <Card>
      <H>{pretty(date)}</H>
      <View style={st.tags}>
        <Text style={st.tag}>
          {PHASE_LABEL[info.phase]}
          {(info.fertile || info.ovulation || info.predictedPeriod) && ' (추정)'}
        </Text>
        {info.cycleDay && !pill && <Text style={st.tag}>주기 {info.cycleDay}일째</Text>}
        {pill && info.pillActive && <Text style={st.tag}>실약 복용일</Text>}
        {pill && info.pillBreak && <Text style={st.tag}>휴약기</Text>}
      </View>
    </Card>
  );
}

export default function DayPanel({ date, hideHeader }: { date: DateStr; hideHeader?: boolean }) {
  const { data, model, setLog, startPeriod, endPeriodOn, removePeriodDay } = useStore();
  const info = dayInfo(model, date);
  const log = data.logs[date] ?? {};
  const pill = data.settings.mode === 'pill';
  const isFuture = diffDays(today(), date) > 0;

  const toggleSymptom = (name: string) => {
    const cur = log.symptoms ?? [];
    setLog(date, { symptoms: cur.includes(name) ? cur.filter((x) => x !== name) : [...cur, name] });
  };

  // 가장 최근 기록된 생리가 이 날짜 전 7일 안에 끝났는지 (끝 날짜 늘리기 버튼용)
  const lastBefore = model.periodRanges.filter((r) => r.end < date).slice(-1)[0];
  const canExtend = lastBefore && diffDays(lastBefore.end, date) <= 7;

  const chance = log.glint ? pregnancyChance(model, date, data.logs) : null;

  return (
    <Card>
      {!hideHeader && <H>{pretty(date)}</H>}
      {!hideHeader && <View style={st.tags}>
        <Text style={st.tag}>
          {PHASE_LABEL[info.phase]}
          {(info.fertile || info.ovulation || info.predictedPeriod) && ' (추정)'}
        </Text>
        {info.cycleDay && !pill && <Text style={st.tag}>주기 {info.cycleDay}일째</Text>}
        {pill && info.pillActive && <Text style={st.tag}>실약 복용일</Text>}
        {pill && info.pillBreak && <Text style={st.tag}>휴약기</Text>}
      </View>}

      {/* 생리 기록 */}
      {!isFuture && (
        <View style={st.section}>
          {info.period ? (
            <View style={st.rowGap}>
              <Btn small kind="ghost" title="이날 끝났어요" onPress={() => endPeriodOn(date)} />
              <Btn small kind="danger" title="이날 생리 아님" onPress={() => removePeriodDay(date)} />
            </View>
          ) : (
            <View style={st.rowGap}>
              <Btn small title="생리 시작" onPress={() => startPeriod(date)} />
              {canExtend && <Btn small kind="ghost" title="여기까지 생리였어요" onPress={() => endPeriodOn(date)} />}
            </View>
          )}
          {info.period && (
            <View style={[st.chips, { marginTop: 10 }]}>
              {FLOW.map((f) => (
                <Chip key={f.key} label={`양 ${f.label}`} color={C.period} on={log.flow === f.key}
                  onPress={() => setLog(date, { flow: log.flow === f.key ? undefined : f.key })} />
              ))}
            </View>
          )}
        </View>
      )}

      {/* 피임약 */}
      {pill && info.pillActive && !isFuture && (
        <View style={st.section}>
          <Chip label={log.pillTaken ? '💊 복용했어요' : '💊 복용 체크'} color={C.pill} on={!!log.pillTaken}
            onPress={() => setLog(date, { pillTaken: !log.pillTaken })} />
        </View>
      )}

      {/* 증상 */}
      {!isFuture && (
        <View style={st.section}>
          {groupsForPhase(info.phase).map((g) => (
            <View key={g.key} style={{ marginBottom: 6 }}>
              <Text style={st.groupTitle}>{g.title}</Text>
              <View style={st.chips}>
                {g.items.map((name) => (
                  <Chip key={g.key + name} label={name} on={!!log.symptoms?.includes(name)} onPress={() => toggleSymptom(name)} />
                ))}
              </View>
            </View>
          ))}
          <Field label="메모" placeholder="오늘 컨디션을 적어 보세요" value={log.note ?? ''}
            onChangeText={(note) => setLog(date, { note })} multiline />
        </View>
      )}

      {/* 하트 = 성관계 기록. 일부러 평범한 이름과 작은 표시만 씁니다. */}
      {!isFuture && (
        <View style={st.section}>
          <View style={st.rowGap}>
            <Chip label="♡"color={C.glint} on={!!log.glint} onPress={() => setLog(date, { glint: !log.glint })} />
            {log.glint && (
              <Chip label={log.protectedGlint ? '피임함' : '피임 안 함'} color={C.sub} on={!!log.protectedGlint}
                onPress={() => setLog(date, { protectedGlint: !log.protectedGlint })} />
            )}
          </View>
          {chance && (
            <View style={st.chance}>
              <P>
                임신 가능성: <Text style={{ fontWeight: '700' }}>{chance.level}</Text>
                <Est />
              </P>
              <P dim>{chance.reason}{log.protectedGlint ? ' 피임을 했다면 가능성은 더 낮아요.' : ''}</P>
              {!pill && <P dim>테스트 권장일: {pretty(testDate(model, date))} 이후</P>}
            </View>
          )}
        </View>
      )}

      {isFuture && <P dim>미래 날짜는 예측만 보여요. 기록은 그날이 되면 할 수 있어요.</P>}
    </Card>
  );
}

const st = StyleSheet.create({
  tags: { flexDirection: 'row', flexWrap: 'wrap', gap: 6, marginBottom: 4 },
  tag: { backgroundColor: C.bg, color: C.ink, fontSize: 13, paddingHorizontal: 10, paddingVertical: 4, borderRadius: 10, overflow: 'hidden' },
  section: { borderTopWidth: 1, borderTopColor: C.line, paddingTop: 12, marginTop: 12 },
  rowGap: { flexDirection: 'row', gap: 8, flexWrap: 'wrap' },
  chips: { flexDirection: 'row', flexWrap: 'wrap' },
  groupTitle: { fontSize: 13, color: C.sub, marginBottom: 6 },
  chance: { marginTop: 10, backgroundColor: '#FBF6E6', borderRadius: 12, padding: 12 },
});
