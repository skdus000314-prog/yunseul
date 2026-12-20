import { Phase } from './cycle';

export type SymptomGroup = { key: string; title: string; items: string[] };

export const SYMPTOM_GROUPS: SymptomGroup[] = [
  {
    key: 'pms',
    title: 'PMS · 생리 전후',
    items: ['부종', '여드름', '유방통', '복통', '두통', '요통', '피로', '식욕 증가', '예민함', '우울감'],
  },
  {
    key: 'ovulation',
    title: '배란기',
    items: ['배란통', '분비물 증가', '유방통', '성욕 변화', '약한 출혈'],
  },
  {
    key: 'body',
    title: '출혈 · 소화 · 기타',
    items: ['부정출혈', '오심', '구토', '설사', '변비', '어지러움', '불면'],
  },
];

/** 지금 시기에 먼저 보여줄 증상 묶음 순서 */
export function groupsForPhase(phase: Phase): SymptomGroup[] {
  const first = phase === 'fertile' || phase === 'ovulation' ? 'ovulation' : 'pms';
  return [...SYMPTOM_GROUPS].sort((a, b) => (a.key === first ? -1 : b.key === first ? 1 : 0));
}
