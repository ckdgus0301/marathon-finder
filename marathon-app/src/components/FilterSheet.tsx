import { Ionicons } from '@expo/vector-icons';
import { useEffect, useState } from 'react';
import { Modal, Pressable, ScrollView, StyleSheet, Switch, Text, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { colors } from '@/lib/theme';

/** 필터 버튼 (선택되면 파란 테두리) */
export function FilterPill({
  label,
  active,
  onPress,
  icon = 'chevron-down',
}: {
  label: string;
  active: boolean;
  onPress: () => void;
  icon?: keyof typeof Ionicons.glyphMap;
}) {
  return (
    <Pressable onPress={onPress} style={[styles.pill, active && styles.pillOn]}>
      <Text style={[styles.pillText, active && styles.pillTextOn]} numberOfLines={1}>
        {label}
      </Text>
      <Ionicons name={icon} size={15} color={active ? colors.brand : colors.textSub} />
    </Pressable>
  );
}

/** 선택 요약: 없으면 기본 이름, 1개면 그 이름, 여러 개면 "첫 번째 외 n" */
export function pillLabel(base: string, selected: string[], labelOf: (v: string) => string = (v) => v) {
  if (!selected.length) return base;
  return selected.length === 1 ? labelOf(selected[0]) : `${labelOf(selected[0])} 외 ${selected.length - 1}`;
}

export interface Toggle {
  key: string;
  label: string;
  value: boolean;
}

/** 아래에서 올라오는 선택 창 */
export function FilterSheet({
  visible,
  title,
  options = [],
  selected = [],
  multi = true,
  toggles,
  onClose,
  onApply,
}: {
  visible: boolean;
  title: string;
  options?: [string, string][];
  selected?: string[];
  multi?: boolean;
  toggles?: Toggle[];
  onClose: () => void;
  onApply: (selected: string[], toggles: Record<string, boolean>) => void;
}) {
  const insets = useSafeAreaInsets();
  const [sel, setSel] = useState(selected);
  const [tg, setTg] = useState<Record<string, boolean>>({});

  useEffect(() => {
    if (!visible) return;
    setSel(selected);
    setTg(Object.fromEntries((toggles ?? []).map((t) => [t.key, t.value])));
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [visible]);

  const pick = (v: string) => {
    if (!multi) {
      onApply(sel.includes(v) ? [] : [v], tg);
      return;
    }
    setSel((s) => (s.includes(v) ? s.filter((x) => x !== v) : [...s, v]));
  };

  return (
    <Modal visible={visible} transparent animationType="slide" onRequestClose={onClose}>
      <Pressable style={styles.backdrop} onPress={onClose} />
      <View style={[styles.sheet, { paddingBottom: insets.bottom + 16 }]}>
        <View style={styles.grab} />
        <View style={styles.head}>
          <Text style={styles.title}>{title}</Text>
          <Pressable onPress={onClose} hitSlop={10}>
            <Ionicons name="close" size={24} color={colors.textSub} />
          </Pressable>
        </View>

        <ScrollView style={styles.scroll} contentContainerStyle={styles.options}>
          {options.map(([v, l]) => {
            const on = sel.includes(v);
            return (
              <Pressable key={v} onPress={() => pick(v)} style={[styles.opt, on && styles.optOn]}>
                <Text style={[styles.optText, on && styles.optTextOn]}>{l}</Text>
              </Pressable>
            );
          })}
          {toggles?.map((t) => (
            <Pressable
              key={t.key}
              style={styles.toggle}
              onPress={() => setTg((s) => ({ ...s, [t.key]: !s[t.key] }))}
            >
              <Text style={styles.toggleText}>{t.label}</Text>
              <Switch
                value={!!tg[t.key]}
                onValueChange={(v) => setTg((s) => ({ ...s, [t.key]: v }))}
                trackColor={{ true: colors.brand, false: colors.border }}
                thumbColor="#fff"
              />
            </Pressable>
          ))}
        </ScrollView>

        {(multi || toggles) && (
          <View style={styles.actions}>
            <Pressable
              style={[styles.btn, styles.btnGhost]}
              onPress={() => {
                setSel([]);
                setTg(Object.fromEntries((toggles ?? []).map((t) => [t.key, false])));
              }}
            >
              <Ionicons name="refresh" size={17} color={colors.textSub} />
              <Text style={styles.btnGhostText}>초기화</Text>
            </Pressable>
            <Pressable style={[styles.btn, styles.btnMain]} onPress={() => onApply(sel, tg)}>
              <Text style={styles.btnMainText}>적용하기</Text>
            </Pressable>
          </View>
        )}
      </View>
    </Modal>
  );
}

const styles = StyleSheet.create({
  pill: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
    paddingHorizontal: 15,
    height: 40,
    borderRadius: 20,
    borderWidth: 1,
    borderColor: colors.border,
    backgroundColor: colors.card,
  },
  pillOn: { borderColor: colors.brand, backgroundColor: colors.brandSoft },
  pillText: { fontSize: 14, color: colors.text, maxWidth: 130 },
  pillTextOn: { color: colors.brand, fontWeight: '600' },
  backdrop: { flex: 1, backgroundColor: 'rgba(0,0,0,0.4)' },
  sheet: {
    backgroundColor: colors.card,
    borderTopLeftRadius: 24,
    borderTopRightRadius: 24,
    paddingHorizontal: 20,
    maxHeight: '75%',
  },
  grab: {
    alignSelf: 'center',
    width: 40,
    height: 4,
    borderRadius: 2,
    backgroundColor: colors.border,
    marginTop: 10,
  },
  head: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', paddingVertical: 16 },
  title: { fontSize: 19, fontWeight: '700', color: colors.text },
  scroll: { flexGrow: 0 },
  options: { flexDirection: 'row', flexWrap: 'wrap', gap: 8, paddingBottom: 8 },
  opt: {
    paddingHorizontal: 16,
    paddingVertical: 10,
    borderRadius: 12,
    borderWidth: 1,
    borderColor: colors.border,
  },
  optOn: { borderColor: colors.brand, backgroundColor: colors.brandSoft },
  optText: { fontSize: 15, color: colors.text },
  optTextOn: { color: colors.brand, fontWeight: '700' },
  toggle: {
    width: '100%',
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    paddingVertical: 10,
  },
  toggleText: { fontSize: 15, color: colors.text },
  actions: { flexDirection: 'row', gap: 10, marginTop: 12 },
  btn: { height: 52, borderRadius: 14, alignItems: 'center', justifyContent: 'center', flexDirection: 'row' },
  btnGhost: { flex: 1, gap: 6, backgroundColor: colors.chip },
  btnGhostText: { fontSize: 16, fontWeight: '600', color: colors.textSub },
  btnMain: { flex: 2, backgroundColor: colors.brand },
  btnMainText: { fontSize: 16, fontWeight: '700', color: '#fff' },
});
