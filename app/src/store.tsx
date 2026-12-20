import AsyncStorage from '@react-native-async-storage/async-storage';
import React, { createContext, useContext, useEffect, useMemo, useRef, useState } from 'react';
import { buildModel, CycleModel, periodEnd } from './cycle';
import { addDays } from './date';
import { AppData, DateStr, DayLog, Period, Settings, SharedSnapshot } from './types';

const KEY = 'yunseul:data:v1';

const DEFAULT: AppData = {
  onboarded: false,
  myName: '',
  settings: { mode: 'natural', cycleLength: 28, periodLength: 5, lutealLength: 14, hideGlint: false },
  periods: [],
  logs: {},
  shareSymptoms: false,
  shareHearts: false,
};

type Store = {
  ready: boolean;
  data: AppData;
  model: CycleModel;
  partnerModel?: CycleModel;
  update: (fn: (d: AppData) => AppData) => void;
  setLog: (date: DateStr, patch: Partial<DayLog>) => void;
  startPeriod: (date: DateStr) => void;
  endPeriodOn: (date: DateStr) => void;
  removePeriodDay: (date: DateStr) => void;
  setSettings: (patch: Partial<Settings>) => void;
  setPartner: (p?: SharedSnapshot) => void;
  resetAll: () => void;
};

const Ctx = createContext<Store | null>(null);

const sortPeriods = (ps: Period[]) => [...ps].sort((a, b) => (a.start < b.start ? -1 : 1));

export function StoreProvider({ children }: { children: React.ReactNode }) {
  const [data, setData] = useState<AppData>(DEFAULT);
  const [ready, setReady] = useState(false);
  const loaded = useRef(false);

  useEffect(() => {
    AsyncStorage.getItem(KEY)
      .then((raw) => {
        if (raw) {
          const saved = JSON.parse(raw) as AppData;
          setData({ ...DEFAULT, ...saved, settings: { ...DEFAULT.settings, ...saved.settings } });
        }
      })
      .finally(() => {
        loaded.current = true;
        setReady(true);
      });
  }, []);

  useEffect(() => {
    if (loaded.current) AsyncStorage.setItem(KEY, JSON.stringify(data));
  }, [data]);

  const model = useMemo(
    () => buildModel({ ...data.settings, periods: data.periods }),
    [data.settings, data.periods],
  );

  const partnerModel = useMemo(() => {
    const p = data.partner;
    if (!p) return undefined;
    return buildModel({ mode: p.mode, ...p.settings, periods: p.periods });
  }, [data.partner]);

  const store: Store = useMemo(() => {
    const update = (fn: (d: AppData) => AppData) => setData((d) => fn(d));
    const len = model.avgPeriod; // 달력에 보이는 생리 기간과 같은 값
    return {
      ready,
      data,
      model,
      partnerModel,
      update,
      setLog: (date, patch) =>
        update((d) => {
          const next = { ...(d.logs[date] ?? {}), ...patch };
          return { ...d, logs: { ...d.logs, [date]: next } };
        }),
      startPeriod: (date) =>
        update((d) => ({ ...d, periods: sortPeriods([...d.periods, { start: date }]) })),
      endPeriodOn: (date) =>
        update((d) => {
          // 이 날짜 이전에 시작한 가장 최근 생리의 끝을 이 날짜로
          const ps = sortPeriods(d.periods);
          const i = ps.map((p) => p.start <= date).lastIndexOf(true);
          if (i < 0) return d;
          ps[i] = { ...ps[i], end: date };
          return { ...d, periods: ps };
        }),
      removePeriodDay: (date) =>
        update((d) => {
          const ps = sortPeriods(d.periods)
            .map((p) => {
              const end = periodEnd(p, len);
              if (date < p.start || date > end) return p;
              if (date === p.start) return null; // 시작일을 지우면 그 기록 전체 삭제
              return { ...p, end: addDays(date, -1) };
            })
            .filter(Boolean) as Period[];
          return { ...d, periods: ps };
        }),
      setSettings: (patch) => update((d) => ({ ...d, settings: { ...d.settings, ...patch } })),
      setPartner: (p) => update((d) => ({ ...d, partner: p })),
      resetAll: () => setData(DEFAULT),
    };
  }, [data, model, partnerModel, ready]);

  return <Ctx.Provider value={store}>{children}</Ctx.Provider>;
}

export function useStore() {
  const s = useContext(Ctx);
  if (!s) throw new Error('StoreProvider 안에서만 사용할 수 있어요');
  return s;
}
