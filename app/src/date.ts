import { DateStr } from './types';

const pad = (n: number) => (n < 10 ? `0${n}` : `${n}`);

export function toStr(d: Date): DateStr {
  return `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`;
}

export function parse(s: DateStr): Date {
  const [y, m, d] = s.split('-').map(Number);
  return new Date(y, m - 1, d);
}

export function today(): DateStr {
  return toStr(new Date());
}

export function addDays(s: DateStr, n: number): DateStr {
  const d = parse(s);
  d.setDate(d.getDate() + n);
  return toStr(d);
}

/** b - a (일 단위) */
export function diffDays(a: DateStr, b: DateStr): number {
  const ms = parse(b).getTime() - parse(a).getTime();
  return Math.round(ms / 86400000);
}

export function inRange(s: DateStr, from: DateStr, to: DateStr): boolean {
  return s >= from && s <= to;
}

const WEEK = ['일', '월', '화', '수', '목', '금', '토'];

export function weekdayLabels() {
  return WEEK;
}

export function pretty(s: DateStr): string {
  const d = parse(s);
  return `${d.getMonth() + 1}월 ${d.getDate()}일 (${WEEK[d.getDay()]})`;
}

/** 달력 한 달 칸 (앞뒤 빈칸 포함, 일요일 시작) */
export function monthGrid(year: number, month: number): (DateStr | null)[] {
  const first = new Date(year, month, 1);
  const days = new Date(year, month + 1, 0).getDate();
  const cells: (DateStr | null)[] = [];
  for (let i = 0; i < first.getDay(); i++) cells.push(null);
  for (let d = 1; d <= days; d++) cells.push(toStr(new Date(year, month, d)));
  while (cells.length % 7 !== 0) cells.push(null);
  return cells;
}
