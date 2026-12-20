import { addDays, diffDays, inRange, today } from './date';
import { DateStr, DayLog, Mode, Period, PillSettings } from './types';

/**
 * 주기 계산
 * ⚠️ 모든 예측은 '평균 주기'와 '배란 후 14일(황체기)' 가정을 바탕으로 한 추정입니다.
 * 실제 배란일은 사람마다, 달마다 다를 수 있습니다.
 */

export type Phase = 'period' | 'follicular' | 'fertile' | 'ovulation' | 'luteal' | 'pms' | 'unknown';

export type DayInfo = {
  period: boolean;          // 기록된 생리
  predictedPeriod: boolean; // 예상 생리 (피임약 모드에서는 휴약기 출혈 예상)
  fertile: boolean;         // 가임기 (추정)
  ovulation: boolean;       // 배란일 (추정)
  pms: boolean;             // 생리 7일 전
  pillActive: boolean;
  pillBreak: boolean;
  cycleDay?: number;        // 주기 몇째 날
  phase: Phase;
};

export type CycleInput = {
  mode: Mode;
  cycleLength: number;
  periodLength: number;
  lutealLength: number;
  pill?: PillSettings;
  periods: Period[];
};

export type CycleModel = {
  input: CycleInput;
  avgCycle: number;
  usedHistory: boolean;  // 실제 기록으로 평균을 냈는지
  recentGaps: number[];    // 평균 주기에 쓴 최근 주기 간격들 (최대 6개)
  avgPeriod: number;       // 평균 생리 기간 ('생리 끝' 기록이 없으면 설정값)
  recentLengths: number[]; // 평균 생리 기간에 쓴 최근 생리 기간들 (최대 6개)
  starts: DateStr[];     // 실제 + 예상 시작일 (오름차순)
  actualCount: number;
  periodRanges: { start: DateStr; end: DateStr }[];
  nextStart?: DateStr;
};

const PREDICT_CYCLES = 12;

export function periodEnd(p: Period, periodLength: number): DateStr {
  return p.end ?? addDays(p.start, periodLength - 1);
}

export function buildModel(input: CycleInput): CycleModel {
  const periods = [...input.periods].sort((a, b) => (a.start < b.start ? -1 : 1));
  const actual = periods.map((p) => p.start);

  // 최근 6개 주기 평균 (18~60일 사이 값만 사용, 웹 시안과 같은 기준)
  const gaps: number[] = [];
  for (let i = 1; i < actual.length; i++) {
    const g = diffDays(actual[i - 1], actual[i]);
    if (g >= 18 && g <= 60) gaps.push(g);
  }
  const recent = gaps.slice(-6);
  const usedHistory = recent.length > 0;
  const avgCycle = usedHistory
    ? Math.round(recent.reduce((a, b) => a + b, 0) / recent.length)
    : input.cycleLength;

  // 최근 6번 생리 기간 평균 ('생리 끝'을 기록한 것만, 1~14일만 사용)
  const recentLengths = periods
    .filter((p) => p.end)
    .map((p) => diffDays(p.start, p.end as DateStr) + 1)
    .filter((n) => n >= 1 && n <= 14)
    .slice(-6);
  const avgPeriod = recentLengths.length
    ? Math.round(recentLengths.reduce((a, b) => a + b, 0) / recentLengths.length)
    : input.periodLength;

  const starts = [...actual];
  if (actual.length > 0) {
    let s = actual[actual.length - 1];
    for (let i = 0; i < PREDICT_CYCLES; i++) {
      s = addDays(s, avgCycle);
      starts.push(s);
    }
  }

  return {
    input,
    avgCycle,
    usedHistory,
    recentGaps: recent,
    avgPeriod,
    recentLengths,
    starts,
    actualCount: actual.length,
    periodRanges: periods.map((p) => ({ start: p.start, end: periodEnd(p, avgPeriod) })),
    nextStart: actual.length > 0 ? starts[actual.length] : undefined,
  };
}

function pillState(date: DateStr, pill?: PillSettings) {
  if (!pill) return { active: false, brk: false };
  const d = diffDays(pill.packStart, date);
  if (d < 0) return { active: false, brk: false };
  const len = pill.activeDays + pill.breakDays;
  const idx = ((d % len) + len) % len;
  return { active: idx < pill.activeDays, brk: idx >= pill.activeDays };
}

export function dayInfo(m: CycleModel, date: DateStr): DayInfo {
  const { input } = m;
  const info: DayInfo = {
    period: m.periodRanges.some((r) => inRange(date, r.start, r.end)),
    predictedPeriod: false,
    fertile: false,
    ovulation: false,
    pms: false,
    pillActive: false,
    pillBreak: false,
    phase: 'unknown',
  };

  // 이 날짜가 속한 주기 찾기
  let idx = -1;
  for (let i = m.starts.length - 1; i >= 0; i--) {
    if (m.starts[i] <= date) { idx = i; break; }
  }

  if (input.mode === 'pill') {
    const ps = pillState(date, input.pill);
    info.pillActive = ps.active;
    info.pillBreak = ps.brk;
    info.predictedPeriod = ps.brk && !info.period && date >= today();
    info.phase = info.period ? 'period' : 'unknown';
    return info;
  }

  if (idx >= 0) {
    const start = m.starts[idx];
    const isPredicted = idx >= m.actualCount;
    info.cycleDay = diffDays(start, date) + 1;
    if (isPredicted && diffDays(start, date) < m.avgPeriod && !info.period) {
      info.predictedPeriod = true;
    }
    const next = m.starts[idx + 1];
    if (next) {
      const ov = addDays(next, -input.lutealLength);
      info.ovulation = date === ov;
      info.fertile = inRange(date, addDays(ov, -5), addDays(ov, 1));
      info.pms = inRange(date, addDays(next, -7), addDays(next, -1));
    }
  }

  if (info.period || info.predictedPeriod) info.phase = 'period';
  else if (info.ovulation) info.phase = 'ovulation';
  else if (info.fertile) info.phase = 'fertile';
  else if (info.pms) info.phase = 'pms';
  else if (info.cycleDay !== undefined) {
    const next = m.starts[idx + 1];
    const ov = next ? addDays(next, -input.lutealLength) : undefined;
    info.phase = ov && date > ov ? 'luteal' : 'follicular';
  }
  return info;
}

export const PHASE_LABEL: Record<Phase, string> = {
  period: '생리 기간',
  follicular: '난포기 (컨디션 좋은 시기)',
  fertile: '가임기',
  ovulation: '배란일',
  luteal: '황체기',
  pms: 'PMS 시기',
  unknown: '기록이 더 필요해요',
};

export type Chance = { level: '높음' | '중간' | '낮음' | '매우 낮음' | '확인 필요'; reason: string };

/** 그날의 임신 가능성 (추정, 의학적 판단 아님) */
export function pregnancyChance(
  m: CycleModel,
  date: DateStr,
  logs: Record<DateStr, DayLog>,
): Chance {
  if (m.input.mode === 'pill') {
    // 직전 7일 실약을 빠짐없이 복용했는지 확인
    let missed = 0;
    for (let i = 0; i < 7; i++) {
      const d = addDays(date, -i);
      if (pillState(d, m.input.pill).active && !logs[d]?.pillTaken) missed++;
    }
    return missed === 0
      ? { level: '매우 낮음', reason: '최근 7일 실약을 모두 복용했어요.' }
      : { level: '확인 필요', reason: `최근 7일 중 ${missed}일 복용 기록이 없어요. 복용을 놓쳤다면 피임 효과가 떨어질 수 있어요.` };
  }
  if (m.actualCount === 0) return { level: '확인 필요', reason: '생리 기록이 있어야 계산할 수 있어요.' };
  const info = dayInfo(m, date);
  // 정자는 최대 5일 생존 → 배란 5일 전 ~ 배란 다음날까지 가능성
  if (info.ovulation) return { level: '높음', reason: '추정 배란일이에요.' };
  if (info.fertile) {
    const idx = m.starts.findIndex((s) => s > date);
    const ov = idx >= 0 ? addDays(m.starts[idx], -m.input.lutealLength) : date;
    const gap = diffDays(date, ov);
    if (gap >= 0 && gap <= 2) return { level: '높음', reason: `배란일 ${gap === 0 ? '당일' : `${gap}일 전`}이에요.` };
    return { level: '중간', reason: '가임기 안에 있어요.' };
  }
  return { level: '낮음', reason: '추정 가임기 밖이에요. 주기가 불규칙하면 달라질 수 있어요.' };
}

/** 임신 테스트 권장일: 예정일이 지난 다음날, 또는 관계 후 21일 중 늦은 날 */
export function testDate(m: CycleModel, glintDate: DateStr): DateStr {
  const after21 = addDays(glintDate, 21);
  const next = m.starts.find((s) => s > glintDate);
  if (!next) return after21;
  const dayAfterExpected = addDays(next, 1);
  return dayAfterExpected < after21 ? dayAfterExpected : after21;
}

/** 예정일이 지났는데 생리 기록이 없으면 지연 일수 */
export function lateDays(m: CycleModel): number {
  if (m.input.mode === 'pill' || !m.nextStart) return 0;
  const d = diffDays(m.nextStart, today());
  return d > 0 ? d : 0;
}
