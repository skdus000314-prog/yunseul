import { today } from './date';
import { AppData, SharedSnapshot } from './types';

/**
 * 연인 공유 (첫 버전)
 * 서버 없이 '공유 코드'를 메시지로 보내고, 상대 앱에 붙여넣는 방식입니다.
 * 메모는 공유하지 않습니다. 하트 기록은 사용자가 켰을 때만 날짜만 넣습니다.
 */
const PREFIX = 'YUNSEUL1:';

export function makeSnapshot(d: AppData): SharedSnapshot {
  const snap: SharedSnapshot = {
    v: 1,
    name: d.myName || '연인',
    createdAt: today(),
    mode: d.settings.mode,
    settings: {
      cycleLength: d.settings.cycleLength,
      periodLength: d.settings.periodLength,
      lutealLength: d.settings.lutealLength,
      pill: d.settings.pill,
    },
    periods: d.periods.slice(-12),
  };
  if (d.shareSymptoms) {
    const symptoms: Record<string, string[]> = {};
    for (const [date, log] of Object.entries(d.logs)) {
      if (log.symptoms?.length) symptoms[date] = log.symptoms;
    }
    snap.symptoms = symptoms;
  }
  if (d.shareHearts) {
    snap.hearts = Object.entries(d.logs).filter(([, log]) => log.glint).map(([date]) => date).sort();
  }
  return snap;
}

export function encode(s: SharedSnapshot): string {
  return PREFIX + btoa(encodeURIComponent(JSON.stringify(s)));
}

export function decode(code: string): SharedSnapshot | null {
  try {
    const trimmed = code.trim();
    const i = trimmed.indexOf(PREFIX);
    if (i < 0) return null;
    const body = trimmed.slice(i + PREFIX.length).split(/\s/)[0];
    const s = JSON.parse(decodeURIComponent(atob(body))) as SharedSnapshot;
    if (s.v !== 1 || !Array.isArray(s.periods)) return null;
    return s;
  } catch {
    return null;
  }
}
