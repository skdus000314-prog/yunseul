// 날짜는 모두 'YYYY-MM-DD' 문자열로 저장합니다 (시간대 문제를 피하기 위해).
export type DateStr = string;

export type Mode = 'natural' | 'pill';

export type PillSettings = {
  /** 현재 피임약 한 팩을 시작한 날 */
  packStart: DateStr;
  /** 실약 일수 (예: 21, 24, 28) */
  activeDays: number;
  /** 휴약/위약 일수 (예: 7, 4, 0) */
  breakDays: number;
};

export type Settings = {
  mode: Mode;
  /** 기록이 2번 이상 쌓이기 전까지 쓰는 기본 주기 길이 */
  cycleLength: number;
  periodLength: number;
  /** 배란일부터 다음 생리까지의 기간. 보통 14일로 추정합니다. */
  lutealLength: number;
  pill?: PillSettings;
  /** 달력에서 하트(♥) 표시를 숨길지 */
  hideGlint: boolean;
};

export type Period = { start: DateStr; end?: DateStr };

export type Flow = 'light' | 'medium' | 'heavy';

export type DayLog = {
  symptoms?: string[];
  flow?: Flow;
  note?: string;
  /** 성관계 기록. 화면에는 '하트 ♥'로만 보입니다. */
  glint?: boolean;
  /** 하트 기록 때 피임 여부 (선택) */
  protectedGlint?: boolean;
  pillTaken?: boolean;
};

/** 연인이 공유 코드로 받아 보는 요약 데이터 */
export type SharedSnapshot = {
  v: 1;
  name: string;
  createdAt: DateStr;
  mode: Mode;
  settings: Pick<Settings, 'cycleLength' | 'periodLength' | 'lutealLength' | 'pill'>;
  periods: Period[];
  /** 공유를 허용한 경우에만 들어갑니다 */
  symptoms?: Record<DateStr, string[]>;
  /** 하트 공유를 켠 경우에만 들어갑니다 */
  hearts?: DateStr[];
};

export type AppData = {
  onboarded: boolean;
  myName: string;
  settings: Settings;
  periods: Period[];
  logs: Record<DateStr, DayLog>;
  partner?: SharedSnapshot;
  shareSymptoms: boolean;
  /** 하트 기록 공유 (기본 끔) */
  shareHearts: boolean;
};
