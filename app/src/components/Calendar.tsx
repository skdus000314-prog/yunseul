import React, { useRef, useState } from 'react';
import { PanResponder, Pressable, StyleSheet, Text, View } from 'react-native';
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
  pred: '#F9C4CC',       // 예상일: 생리보다 연한 분홍
  fer: '#8FD0CC',        // 가임기: 청록
  ovu: '#4FA9A4',        // 배란일: 가임기보다 조금 진한 청록 (가임기 막대에 이어져요)
  brk: '#C9BEEA',        // 휴약기: 연보라
};
type Band = keyof typeof BAR | '';

/** 막대 안 글씨 색 */
const INK: Record<keyof typeof BAR, string> = {
  period: '#FFFFFF',
  pred: '#B23A48',
  fer: '#1F5E5B',
  ovu: '#FFFFFF',
  brk: '#4B3F78',
};

/** 이어지는 막대인지 볼 때는 배란일을 가임기와 같은 묶음으로 봐요 */
const group = (b: Band) => (b === 'ovu' ? 'fer' : b);

function bandOf(info: DayInfo, pill: boolean): Band {
  if (info.period) return 'period';
  if (info.predictedPeriod) return 'pred';
  if (pill) return info.pillBreak ? 'brk' : '';
  if (info.ovulation) return 'ovu';
  if (info.fertile) return 'fer';
  return '';
}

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
  // 옆으로 밀면 달이 넘어가요: 왼쪽으로 밀면 다음 달, 오른쪽으로 밀면 이전 달
  const swipe = useRef(
    PanResponder.create({
      onMoveShouldSetPanResponderCapture: (_e, g) => Math.abs(g.dx) > 20 && Math.abs(g.dx) > Math.abs(g.dy) * 1.5,
      onPanResponderTerminationRequest: () => false,
      onPanResponderRelease: (_e, g) => {
        if (g.dx <= -50) move(1);
        else if (g.dx >= 50) move(-1);
      },
    }),
  ).current;
  const goToday = () => setCursor({ y: tDate.getFullYear(), m: tDate.getMonth() });
  const onThisMonth = cursor.y === tDate.getFullYear() && cursor.m === tDate.getMonth();

  const cells = monthGrid(cursor.y, cursor.m);
  const pill = model.input.mode === 'pill';
  const infos = cells.map((d) => (d ? dayInfo(model, d) : null));
  const bands = infos.map((info) => (info ? bandOf(info, pill) : ('' as Band)));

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

      <View style={s.grid} {...swipe.panHandlers}>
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
          // 글씨는 막대가 처음 시작하는 칸에만 (주가 바뀌어도 다시 쓰지 않아요). 배란일 칸에는 늘 "배란일"
          const firstDay = group(bands[i - 1]) !== group(band);
          const label = band === 'ovu' ? '배란일' : firstDay ? (band === 'period' ? '생리' : band === 'pred' ? '예정' : band === 'fer' ? '가임기' : '') : '';
          return (
            <Pressable key={d} style={[s.cell, label !== '' && { zIndex: 1 }]} onPress={() => onSelect?.(d)}>
              <View style={[s.day, d === t && s.todayCircle, isSel && s.selected]}>
                <Text style={[s.num, d === t && { fontWeight: '700' }]}>{parse(d).getDate()}</Text>
              </View>
              {/* 막대는 숫자 밑 줄에 따로 놓여서 숫자를 가리지 않아요 (빈 날도 자리는 남겨요) */}
              <View style={[s.bar, band !== '' && starts && s.barStart, band !== '' && ends && s.barEnd, band !== '' && { backgroundColor: BAR[band] }]}>
                {band !== '' && label !== '' && (
                  <Text numberOfLines={1} style={[s.barText, { color: INK[band] }, band === 'ovu' && { textAlign: 'center', width: '100%', paddingHorizontal: 0 }]}>{label}</Text>
                )}
              </View>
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
  const items: { label: string; color: string; dot?: boolean }[] = pill
    ? [
        { label: '생리', color: BAR.period },
        { label: '휴약기', color: BAR.brk },
        { label: '출혈 예상', color: BAR.pred },
        { label: '복용함', color: C.pill, dot: true },
      ]
    : [
        { label: '생리', color: BAR.period },
        { label: '예상', color: BAR.pred },
        { label: '가임기', color: BAR.fer },
        { label: '배란일', color: BAR.ovu },
      ];
  return (
    <View style={s.legend}>
      {items.map((it) => (
        <View key={it.label} style={s.legendItem}>
          {it.dot ? (
            <View style={[s.legendDot, { backgroundColor: it.color }]} />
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
  wrap: { backgroundColor: C.bg },
  header: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', paddingHorizontal: 8, marginBottom: 8 },
  arrow: { fontSize: 20, color: C.ink, width: 44, height: 44, lineHeight: 42, textAlign: 'center', borderRadius: 22, borderWidth: 1, borderColor: C.line, overflow: 'hidden' },
  titleRow: { flexDirection: 'row', alignItems: 'center', gap: 8 },
  title: { fontSize: 18, fontWeight: '700', color: C.ink },
  todayBtn: { borderWidth: 1, borderColor: C.line, borderRadius: 99, paddingVertical: 4, paddingHorizontal: 10 },
  todayBtnText: { fontSize: 13, fontWeight: '700', color: C.water },
  row: { flexDirection: 'row' },
  week: { flex: 1, textAlign: 'center', color: C.sub, fontSize: 13, paddingTop: 4, paddingBottom: 6 },
  grid: { flexDirection: 'row', flexWrap: 'wrap' },
  // 숫자와 막대 사이를 띄우려고 칸을 조금 세로로 길게 해요
  cell: { width: `${100 / 7}%`, alignItems: 'center', paddingTop: 6, paddingBottom: 8 },
  day: { width: 30, height: 30, borderRadius: 15, alignItems: 'center', justifyContent: 'center' },
  todayCircle: { backgroundColor: '#E9EBEF' },
  selected: { borderWidth: 2, borderColor: C.water },
  num: { fontSize: 15, color: C.ink },
  // 날짜 아래 네모난 가로 막대: 옆 칸과 이어지도록 칸 밖으로 살짝 넓혀요
  bar: { alignSelf: 'stretch', marginTop: 5, marginHorizontal: -1, height: 13, justifyContent: 'center' },
  barText: { fontSize: 9, lineHeight: 13, fontWeight: '700', paddingHorizontal: 3, width: 60 },
  barStart: { marginLeft: 5 },
  barEnd: { marginRight: 5 },
  glint: { position: 'absolute', top: 3, right: 5, fontSize: 8, color: C.glint },
  symDot: { position: 'absolute', top: 5, left: 6, width: 4, height: 4, borderRadius: 2, backgroundColor: C.sub },
  pillDot: { position: 'absolute', bottom: 1, width: 5, height: 5, borderRadius: 3, backgroundColor: C.pill },
  legend: { flexDirection: 'row', justifyContent: 'center', columnGap: 16, rowGap: 6, marginTop: 14, marginBottom: 10, flexWrap: 'wrap' },
  legendItem: { flexDirection: 'row', alignItems: 'center', gap: 5 },
  legendBar: { width: 18, height: 6 },
  legendDot: { width: 10, height: 10, borderRadius: 5 },
  legendText: { fontSize: 13, color: C.sub },
});
