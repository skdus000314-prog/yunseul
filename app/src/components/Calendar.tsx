import React, { useState } from 'react';
import { Pressable, StyleSheet, Text, View } from 'react-native';
import { CycleModel, DayInfo, dayInfo } from '../cycle';
import { monthGrid, parse, today, weekdayLabels } from '../date';
import { C } from '../theme';
import { DateStr, DayLog } from '../types';

type Props = {
  model: CycleModel;
  logs?: Record<DateStr, DayLog>;
  /** 공유받은 증상 (연인 달력용) */
  symptomDates?: Record<DateStr, string[]>;
  /** 공유받은 하트 날짜 (연인 달력용) */
  heartDates?: DateStr[];
  selected?: DateStr;
  onSelect?: (d: DateStr) => void;
  hideGlint?: boolean;
};

/** 날짜 아래 가로 막대 색 (웹 시안과 같은 규칙) */
const BAR = {
  period: C.period,      // 생리: 진한 빨강
  pred: C.period,        // 예상일: 빨간 점선
  fer: '#8FD0CC',        // 가임기: 청록
  ovu: '#F2B134',        // 배란일: 노랑
  brk: '#C9BEEA',        // 휴약기: 연보라
};
type Band = keyof typeof BAR | '';

function bandOf(info: DayInfo, pill: boolean): Band {
  if (info.period) return 'period';
  if (info.predictedPeriod) return 'pred';
  if (pill) return info.pillBreak ? 'brk' : '';
  if (info.ovulation) return 'ovu';
  if (info.fertile) return 'fer';
  return '';
}

/** 이어지는 막대인지 볼 때는 배란일을 가임기와 같은 묶음으로 봐요 */
const group = (b: Band) => (b === 'ovu' ? 'fer' : b);

export default function Calendar({ model, logs = {}, symptomDates, heartDates, selected, onSelect, hideGlint }: Props) {
  const t = today();
  const tDate = parse(t);
  const [cursor, setCursor] = useState(() => {
    const d = parse(selected ?? t);
    return { y: d.getFullYear(), m: d.getMonth() };
  });

  const move = (delta: number) =>
    setCursor(({ y, m }) => {
      const d = new Date(y, m + delta, 1);
      return { y: d.getFullYear(), m: d.getMonth() };
    });
  const goToday = () => setCursor({ y: tDate.getFullYear(), m: tDate.getMonth() });
  const onThisMonth = cursor.y === tDate.getFullYear() && cursor.m === tDate.getMonth();

  const cells = monthGrid(cursor.y, cursor.m);
  const pill = model.input.mode === 'pill';
  const bands = cells.map((d) => (d ? bandOf(dayInfo(model, d), pill) : ('' as Band)));

  return (
    <View style={s.wrap}>
      <View style={s.header}>
        <Pressable onPress={() => move(-1)} hitSlop={12} accessibilityLabel="이전 달"><Text style={s.arrow}>‹</Text></Pressable>
        <View style={s.titleRow}>
          <Text style={s.title}>{cursor.y}년 {cursor.m + 1}월</Text>
          {!onThisMonth && (
            <Pressable onPress={goToday} hitSlop={8} style={s.todayBtn} accessibilityLabel="오늘로 돌아가기">
              <Text style={s.todayBtnText}>오늘</Text>
            </Pressable>
          )}
        </View>
        <Pressable onPress={() => move(1)} hitSlop={12} accessibilityLabel="다음 달"><Text style={s.arrow}>›</Text></Pressable>
      </View>

      <View style={s.row}>
        {weekdayLabels().map((w, i) => (
          <Text key={w} style={[s.week, i === 0 && { color: C.period }]}>{w}</Text>
        ))}
      </View>

      <View style={s.grid}>
        {cells.map((d, i) => {
          if (!d) return <View key={`e${i}`} style={s.cell} />;
          const log = logs[d];
          const hasSymptom = !!(log?.symptoms?.length || symptomDates?.[d]?.length);
          const isSel = d === selected;
          const band = bands[i];
          const col = i % 7;
          // 막대가 여기서 시작하거나 끝나면 그쪽 끝을 살짝 안으로 들여요
          const starts = col === 0 || group(bands[i - 1]) !== group(band);
          const ends = col === 6 || group(bands[i + 1]) !== group(band);
          return (
            <Pressable key={d} style={s.cell} onPress={() => onSelect?.(d)}>
              <View style={[s.day, d === t && s.todayCircle, isSel && s.selected]}>
                <Text style={[s.num, d === t && { fontWeight: '700' }]}>{parse(d).getDate()}</Text>
              </View>
              {band !== '' && (
                <View style={[s.bar, starts && s.barStart, ends && s.barEnd, band !== 'pred' && { backgroundColor: BAR[band] }]}>
                  {band === 'pred' && (
                    <View style={s.dashes}>
                      <View style={s.dash} />
                      <View style={s.dash} />
                      <View style={s.dash} />
                    </View>
                  )}
                </View>
              )}
              {(log?.glint || heartDates?.includes(d)) && !hideGlint && <Text style={s.glint}>♥</Text>}
              {hasSymptom && <View style={s.symDot} />}
              {pill && log?.pillTaken && <View style={s.pillDot} />}
            </Pressable>
          );
        })}
      </View>

      <Legend pill={pill} />
    </View>
  );
}

function Legend({ pill }: { pill: boolean }) {
  const items: { label: string; color: string; dashed?: boolean; dot?: boolean }[] = pill
    ? [
        { label: '생리', color: BAR.period },
        { label: '휴약기', color: BAR.brk },
        { label: '출혈 예상', color: BAR.pred, dashed: true },
        { label: '복용함', color: C.pill, dot: true },
      ]
    : [
        { label: '생리', color: BAR.period },
        { label: '예상', color: BAR.pred, dashed: true },
        { label: '가임기', color: BAR.fer },
        { label: '배란일', color: BAR.ovu },
      ];
  return (
    <View style={s.legend}>
      {items.map((it) => (
        <View key={it.label} style={s.legendItem}>
          {it.dot ? (
            <View style={[s.legendDot, { backgroundColor: it.color }]} />
          ) : it.dashed ? (
            <View style={[s.legendBar, s.dashes]}>
              <View style={[s.dash, { backgroundColor: it.color }]} />
              <View style={[s.dash, { backgroundColor: it.color }]} />
              <View style={[s.dash, { backgroundColor: it.color }]} />
            </View>
          ) : (
            <View style={[s.legendBar, { backgroundColor: it.color }]} />
          )}
          <Text style={s.legendText}>{it.label}</Text>
        </View>
      ))}
    </View>
  );
}

const s = StyleSheet.create({
  wrap: { backgroundColor: C.card, borderRadius: 18, padding: 12 },
  header: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', paddingHorizontal: 8, marginBottom: 8 },
  arrow: { fontSize: 28, color: C.water, paddingHorizontal: 8 },
  titleRow: { flexDirection: 'row', alignItems: 'center', gap: 8 },
  title: { fontSize: 18, fontWeight: '700', color: C.ink },
  todayBtn: { borderWidth: 1, borderColor: C.line, borderRadius: 99, paddingVertical: 4, paddingHorizontal: 10 },
  todayBtnText: { fontSize: 13, fontWeight: '700', color: C.water },
  row: { flexDirection: 'row' },
  week: { flex: 1, textAlign: 'center', color: C.sub, fontSize: 12, marginBottom: 4 },
  grid: { flexDirection: 'row', flexWrap: 'wrap' },
  cell: { width: `${100 / 7}%`, aspectRatio: 1, alignItems: 'center', paddingTop: '14%' },
  day: { width: 30, height: 30, borderRadius: 15, alignItems: 'center', justifyContent: 'center' },
  todayCircle: { backgroundColor: '#E9EBEF' },
  selected: { borderWidth: 1.5, borderColor: C.water },
  num: { fontSize: 15, color: C.ink },
  // 날짜 아래 네모난 가로 막대: 옆 칸과 이어지도록 칸 밖으로 살짝 넓혀요
  bar: { position: 'absolute', left: -1, right: -1, bottom: '16%', height: 7 },
  barStart: { left: 5 },
  barEnd: { right: 5 },
  dashes: { flex: 1, flexDirection: 'row', justifyContent: 'space-between', opacity: 0.75 },
  dash: { width: '28%', height: '100%', backgroundColor: C.period },
  glint: { position: 'absolute', top: 3, right: 5, fontSize: 8, color: C.glint },
  symDot: { position: 'absolute', top: 5, left: 6, width: 4, height: 4, borderRadius: 2, backgroundColor: C.sub },
  pillDot: { position: 'absolute', bottom: '4%', width: 5, height: 5, borderRadius: 3, backgroundColor: C.pill },
  legend: { flexDirection: 'row', justifyContent: 'center', gap: 14, marginTop: 10, flexWrap: 'wrap' },
  legendItem: { flexDirection: 'row', alignItems: 'center', gap: 5 },
  legendBar: { width: 18, height: 6 },
  legendDot: { width: 8, height: 8, borderRadius: 4 },
  legendText: { fontSize: 12, color: C.sub },
});
