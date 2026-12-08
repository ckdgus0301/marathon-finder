import type { ReactNode } from 'react';
import { Pressable, StyleSheet, Text, TextInput, View } from 'react-native';
import { RACE_DISTS } from '@/lib/calc';
import { colors } from '@/lib/theme';

export function Panel({ title, desc, children }: { title: string; desc: string; children: ReactNode }) {
  return (
    <View style={ui.panel}>
      <Text style={ui.title}>{title}</Text>
      <Text style={ui.desc}>{desc}</Text>
      <View style={{ gap: 16, marginTop: 18 }}>{children}</View>
    </View>
  );
}

export function Field({
  label,
  value,
  onChange,
  placeholder = '0',
  unit,
  hint,
  text,
}: {
  label: string;
  value: string;
  onChange: (v: string) => void;
  placeholder?: string;
  unit?: string;
  hint?: string;
  text?: boolean;
}) {
  return (
    <View style={{ gap: 8 }}>
      <Text style={ui.label}>{label}</Text>
      <View style={ui.inputWrap}>
        <TextInput
          style={ui.input}
          value={value}
          onChangeText={onChange}
          placeholder={placeholder}
          placeholderTextColor="#B4BAC3"
          keyboardType={text ? 'default' : 'decimal-pad'}
        />
        {unit && <Text style={ui.unit}>{unit}</Text>}
      </View>
      {hint && <Text style={ui.hint}>{hint}</Text>}
    </View>
  );
}

export function TimeField({
  label,
  h,
  m,
  s,
  onH,
  onM,
  onS,
  noHour,
}: {
  label: string;
  h: string;
  m: string;
  s: string;
  onH: (v: string) => void;
  onM: (v: string) => void;
  onS: (v: string) => void;
  noHour?: boolean;
}) {
  const box = (v: string, set: (v: string) => void, u: string) => (
    <View style={[ui.inputWrap, { flex: 1 }]}>
      <TextInput
        style={[ui.input, { textAlign: 'center' }]}
        value={v}
        onChangeText={set}
        placeholder="0"
        placeholderTextColor="#B4BAC3"
        keyboardType="number-pad"
        maxLength={3}
      />
      <Text style={ui.unit}>{u}</Text>
    </View>
  );
  return (
    <View style={{ gap: 8 }}>
      <Text style={ui.label}>{label}</Text>
      <View style={{ flexDirection: 'row', gap: 8 }}>
        {!noHour && box(h, onH, '시')}
        {box(m, onM, '분')}
        {box(s, onS, '초')}
      </View>
    </View>
  );
}

/** 거리 빠른 선택 (5km / 10km / 하프 / 풀코스) */
export function DistPicker({ value, onChange, label = '거리' }: { value: string; onChange: (v: string) => void; label?: string }) {
  return (
    <View style={{ gap: 8 }}>
      <Text style={ui.label}>{label}</Text>
      <View style={ui.inputWrap}>
        <TextInput
          style={ui.input}
          value={value}
          onChangeText={onChange}
          placeholder="0.0"
          placeholderTextColor="#B4BAC3"
          keyboardType="decimal-pad"
        />
        <Text style={ui.unit}>km</Text>
      </View>
      <View style={{ flexDirection: 'row', gap: 6 }}>
        {RACE_DISTS.map(([l, d]) => {
          const on = Number(value) === d;
          return (
            <Pressable key={l} style={[ui.quick, on && ui.quickOn]} onPress={() => onChange(String(d))}>
              <Text style={[ui.quickText, on && ui.quickTextOn]}>{l}</Text>
            </Pressable>
          );
        })}
      </View>
    </View>
  );
}

export function Seg<T extends string>({ items, value, onChange }: { items: [T, string][]; value: T; onChange: (v: T) => void }) {
  return (
    <View style={ui.seg}>
      {items.map(([k, l]) => (
        <Pressable key={k} style={[ui.segBtn, value === k && ui.segOn]} onPress={() => onChange(k)}>
          <Text style={[ui.segText, value === k && ui.segTextOn]}>{l}</Text>
        </Pressable>
      ))}
    </View>
  );
}

export function Result({ rows, big }: { rows: [string, string][]; big?: [string, string] }) {
  return (
    <View style={ui.result}>
      {big && (
        <View style={{ marginBottom: rows.length ? 12 : 0 }}>
          <Text style={ui.bigLabel}>{big[0]}</Text>
          <Text style={ui.big}>{big[1]}</Text>
        </View>
      )}
      {rows.map(([k, v]) => (
        <View key={k} style={ui.row}>
          <Text style={ui.rowKey}>{k}</Text>
          <Text style={ui.rowVal}>{v}</Text>
        </View>
      ))}
    </View>
  );
}

export function Note({ children }: { children: ReactNode }) {
  return <Text style={ui.note}>{children}</Text>;
}

export const ui = StyleSheet.create({
  panel: { backgroundColor: colors.card, borderRadius: 20, padding: 20, borderWidth: 1, borderColor: colors.border },
  title: { fontSize: 20, fontWeight: '800', color: colors.text, textAlign: 'center' },
  desc: { fontSize: 14, color: colors.textSub, textAlign: 'center', marginTop: 6, lineHeight: 20 },
  label: { fontSize: 15, fontWeight: '600', color: colors.text },
  inputWrap: {
    flexDirection: 'row',
    alignItems: 'center',
    height: 50,
    borderRadius: 13,
    borderWidth: 1,
    borderColor: colors.border,
    backgroundColor: '#FBFCFD',
    paddingHorizontal: 14,
  },
  // minWidth 0: 웹에서 입력칸이 글자 폭만큼 넓어져 칸 밖으로 넘치지 않게
  input: { flex: 1, minWidth: 0, fontSize: 17, fontWeight: '600', color: colors.text, padding: 0 },
  unit: { fontSize: 14, color: colors.textMuted, marginLeft: 4 },
  hint: { fontSize: 12, color: colors.textMuted, lineHeight: 17 },
  quick: { flex: 1, alignItems: 'center', paddingVertical: 8, borderRadius: 10, backgroundColor: colors.chip },
  quickOn: { backgroundColor: colors.brandSoft },
  quickText: { fontSize: 13, fontWeight: '600', color: colors.textSub },
  quickTextOn: { color: colors.brand },
  seg: { flexDirection: 'row', backgroundColor: colors.chip, borderRadius: 13, padding: 4 },
  segBtn: { flex: 1, alignItems: 'center', paddingVertical: 9, borderRadius: 10 },
  segOn: { backgroundColor: colors.card },
  segText: { fontSize: 14, color: colors.textMuted, fontWeight: '600' },
  segTextOn: { color: colors.text, fontWeight: '800' },
  result: { backgroundColor: '#F3F7FF', borderRadius: 16, padding: 18 },
  bigLabel: { fontSize: 13, color: colors.textSub, fontWeight: '600' },
  big: { fontSize: 34, fontWeight: '900', color: colors.brand, marginTop: 2, letterSpacing: -0.5 },
  row: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    paddingVertical: 9,
    borderTopWidth: 1,
    borderTopColor: '#E2EAF8',
  },
  rowKey: { fontSize: 14, color: colors.textSub, flexShrink: 1, paddingRight: 8 },
  rowVal: { fontSize: 15, fontWeight: '800', color: colors.text },
  note: { fontSize: 12, color: colors.textMuted, lineHeight: 18 },
});
