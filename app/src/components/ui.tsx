import React from 'react';
import { Pressable, StyleSheet, Text, TextInput, TextInputProps, View, ViewStyle } from 'react-native';
import { C, R } from '../theme';

export function Card({ children, style }: { children: React.ReactNode; style?: ViewStyle }) {
  return <View style={[s.card, style]}>{children}</View>;
}

export function H({ children }: { children: React.ReactNode }) {
  return <Text style={s.h}>{children}</Text>;
}

export function P({ children, dim }: { children: React.ReactNode; dim?: boolean }) {
  return <Text style={[s.p, dim && { color: C.sub, fontSize: 13 }]}>{children}</Text>;
}

/** 추정한 값 옆에 붙이는 작은 표시 */
export function Est() {
  return <Text style={s.est}> 추정</Text>;
}

export function Btn({ title, onPress, kind = 'primary', small }: { title: string; onPress: () => void; kind?: 'primary' | 'ghost' | 'danger'; small?: boolean }) {
  return (
    <Pressable
      onPress={onPress}
      style={({ pressed }) => [
        s.btn,
        // 웹 시안과 같아요: 주 버튼은 생리 빨강, 보조 버튼은 회색 바탕+선
        kind === 'primary' && { backgroundColor: C.period },
        kind === 'ghost' && { backgroundColor: C.card, borderWidth: 1, borderColor: C.line },
        kind === 'danger' && { backgroundColor: C.periodSoft },
        small && { paddingVertical: 8, paddingHorizontal: 12 },
        pressed && { opacity: 0.7 },
      ]}
    >
      <Text style={[s.btnText, kind !== 'primary' && { color: kind === 'danger' ? C.period : C.ink, fontWeight: kind === 'danger' ? '700' : '500' }]}>{title}</Text>
    </Pressable>
  );
}

export function Chip({ label, on, onPress, color = C.water }: { label: string; on: boolean; onPress: () => void; color?: string }) {
  return (
    <Pressable onPress={onPress} style={[s.chip, on && { backgroundColor: color, borderColor: color }]}>
      <Text style={[s.chipText, on && { color: '#fff', fontWeight: '700' }]}>{label}</Text>
    </Pressable>
  );
}

export function Field(props: TextInputProps & { label: string }) {
  const { label, style, ...rest } = props;
  return (
    <View style={{ marginBottom: 10 }}>
      <Text style={s.label}>{label}</Text>
      <TextInput placeholderTextColor={C.sub} style={[s.input, style]} {...rest} />
    </View>
  );
}

/** − 숫자 + 스테퍼 */
export function Stepper({ label, value, min, max, onChange }: { label: string; value: number; min: number; max: number; onChange: (n: number) => void }) {
  return (
    <View style={s.stepRow}>
      <Text style={s.p}>{label}</Text>
      <View style={s.stepper}>
        <Pressable hitSlop={8} onPress={() => onChange(Math.max(min, value - 1))}><Text style={s.stepBtn}>−</Text></Pressable>
        <Text style={s.stepVal}>{value}일</Text>
        <Pressable hitSlop={8} onPress={() => onChange(Math.min(max, value + 1))}><Text style={s.stepBtn}>＋</Text></Pressable>
      </View>
    </View>
  );
}

export const s = StyleSheet.create({
  card: { backgroundColor: C.card, borderRadius: R + 4, padding: 16, marginBottom: 12 },
  h: { fontSize: 18, fontWeight: '700', color: C.ink, marginBottom: 8 },
  p: { fontSize: 15, color: C.ink, lineHeight: 22 },
  est: { fontSize: 11, color: C.sub },
  btn: { borderRadius: R, minHeight: 44, justifyContent: 'center', paddingVertical: 10, paddingHorizontal: 14, alignItems: 'center' },
  btnText: { color: '#fff', fontWeight: '700', fontSize: 15 },
  chip: { borderWidth: 1, borderColor: C.line, backgroundColor: C.bg, borderRadius: 99, minHeight: 40, justifyContent: 'center', paddingHorizontal: 14, marginRight: 8, marginBottom: 8 },
  chipText: { fontSize: 15, color: C.ink },
  label: { fontSize: 13, color: C.sub, marginBottom: 4 },
  input: { borderWidth: 1, borderColor: C.line, borderRadius: R, padding: 12, fontSize: 15, color: C.ink, backgroundColor: C.bg },
  stepRow: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', paddingVertical: 8 },
  stepper: { flexDirection: 'row', alignItems: 'center', gap: 14 },
  stepBtn: { fontSize: 22, color: C.water, paddingHorizontal: 6 },
  stepVal: { fontSize: 16, fontWeight: '600', color: C.ink, minWidth: 44, textAlign: 'center' },
});
