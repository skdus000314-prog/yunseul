import React, { useState } from 'react';
import { Pressable, StyleSheet, Text, View } from 'react-native';
import { CycleModel, dayInfo } from '../cycle';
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

export default function Calendar({ model, logs = {}, symptomDates, heartDates, selected, onSelect, hideGlint }: Props) {
  const t = today();
  const [cursor, setCursor] = useState(() => {
    const d = parse(selected ?? t);
    return { y: d.getFullYear(), m: d.getMonth() };
  });

  const move = (delta: number) =>
    setCursor(({ y, m }) => {
      const d = new Date(y, m + delta, 1);
      return { y: d.getFullYear(), m: d.getMonth() };
    });

  const cells = monthGrid(cursor.y, cursor.m);
  const pill = model.input.mode === 'pill';

  return (
    <View style={s.wrap}>
      <View style={s.header}>
        <Pressable onPress={() => move(-1)} hitSlop={12}><Text style={s.arrow}>‹</Text></Pressable>
        <Text style={s.title}>{cursor.y}년 {cursor.m + 1}월</Text>
        <Pressable onPress={() => move(1)} hitSlop={12}><Text style={s.arrow}>›</Text></Pressable>
      </View>

      <View style={s.row}>
        {weekdayLabels().map((w, i) => (
          <Text key={w} style={[s.week, i === 0 && { color: C.period }]}>{w}</Text>
        ))}
      </View>

      <View style={s.grid}>
        {cells.map((d, i) => {
          if (!d) return <View key={`e${i}`} style={s.cell} />;
          const info = dayInfo(model, d);
          const log = logs[d];
          const hasSymptom = !!(log?.symptoms?.length || symptomDates?.[d]?.length);
          const isSel = d === selected;
          return (
            <Pressable key={d} style={s.cell} onPress={() => onSelect?.(d)}>
              <View
                style={[
                  s.day,
                  info.fertile && !pill && { backgroundColor: C.waterSoft },
                  info.pillBreak && { backgroundColor: '#EEE9F8' },
                  info.ovulation && { borderWidth: 2, borderColor: C.ovulation },
                  info.predictedPeriod && { borderWidth: 1.5, borderColor: C.period, borderStyle: 'dashed' },
                  info.period && { backgroundColor: C.period },
                  isSel && s.selected,
                ]}
              >
                <Text
                  style={[
                    s.num,
                    d === t && s.today,
                    info.period && { color: '#fff', fontWeight: '700' },
                  ]}
                >
                  {parse(d).getDate()}
                </Text>
              </View>
              {(log?.glint || heartDates?.includes(d)) && !hideGlint && <Text style={s.glint}>♥</Text>}
              <View style={s.dots}>
                {hasSymptom && <View style={[s.dot, { backgroundColor: C.sub }]} />}
                {pill && log?.pillTaken && <View style={[s.dot, { backgroundColor: C.pill }]} />}
              </View>
            </Pressable>
          );
        })}
      </View>

      <Legend pill={pill} />
    </View>
  );
}

function Legend({ pill }: { pill: boolean }) {
  const items = pill
    ? [
        { label: '생리', style: { backgroundColor: C.period } },
        { label: '휴약기', style: { backgroundColor: '#EEE9F8' } },
        { label: '복용함', style: { backgroundColor: C.pill, width: 8, height: 8 } },
      ]
    : [
        { label: '생리', style: { backgroundColor: C.period } },
        { label: '예상', style: { borderWidth: 1.5, borderColor: C.period, borderStyle: 'dashed' as const } },
        { label: '가임기', style: { backgroundColor: C.waterSoft } },
        { label: '배란일', style: { borderWidth: 2, borderColor: C.ovulation } },
      ];
  return (
    <View style={s.legend}>
      {items.map((it) => (
        <View key={it.label} style={s.legendItem}>
          <View style={[s.legendSwatch, it.style]} />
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
  title: { fontSize: 18, fontWeight: '700', color: C.ink },
  row: { flexDirection: 'row' },
  week: { flex: 1, textAlign: 'center', color: C.sub, fontSize: 12, marginBottom: 4 },
  grid: { flexDirection: 'row', flexWrap: 'wrap' },
  cell: { width: `${100 / 7}%`, aspectRatio: 0.9, alignItems: 'center', justifyContent: 'center' },
  day: { width: 36, height: 36, borderRadius: 18, alignItems: 'center', justifyContent: 'center' },
  selected: { shadowColor: C.ink, shadowOpacity: 0.25, shadowRadius: 4, shadowOffset: { width: 0, height: 1 }, elevation: 3, transform: [{ scale: 1.08 }] },
  num: { fontSize: 15, color: C.ink },
  today: { fontWeight: '800', textDecorationLine: 'underline' },
  glint: { position: 'absolute', top: 2, right: 6, fontSize: 8, color: C.glint },
  dots: { flexDirection: 'row', gap: 3, height: 5, marginTop: 2 },
  dot: { width: 5, height: 5, borderRadius: 3 },
  legend: { flexDirection: 'row', justifyContent: 'center', gap: 14, marginTop: 10, flexWrap: 'wrap' },
  legendItem: { flexDirection: 'row', alignItems: 'center', gap: 5 },
  legendSwatch: { width: 14, height: 14, borderRadius: 7 },
  legendText: { fontSize: 12, color: C.sub },
});
