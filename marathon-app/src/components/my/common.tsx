import { Ionicons } from '@expo/vector-icons';
import type { ReactNode } from 'react';
import { Pressable, StyleSheet, Text, View } from 'react-native';
import { colors, shadow } from '@/lib/theme';

type IconName = keyof typeof Ionicons.glyphMap;

export function Card({ children, style }: { children: ReactNode; style?: object }) {
  return <View style={[s.card, style]}>{children}</View>;
}

export function Empty({
  icon,
  title,
  sub,
  action,
  onAction,
}: {
  icon: IconName;
  title: string;
  sub?: string;
  action?: string;
  onAction?: () => void;
}) {
  return (
    <Card style={s.empty}>
      <Ionicons name={icon} size={40} color={colors.brand} />
      <Text style={s.emptyTitle}>{title}</Text>
      {sub && <Text style={s.emptySub}>{sub}</Text>}
      {action && (
        <Pressable style={s.mainBtn} onPress={onAction}>
          <Text style={s.mainBtnText}>{action}</Text>
        </Pressable>
      )}
    </Card>
  );
}

export function MainButton({ label, onPress, outline, icon }: { label: string; onPress: () => void; outline?: boolean; icon?: IconName }) {
  return (
    <Pressable
      style={({ pressed }) => [s.btn, outline ? s.btnOutline : s.btnFill, pressed && { opacity: 0.85 }]}
      onPress={onPress}
    >
      {icon && <Ionicons name={icon} size={18} color={outline ? colors.brand : '#fff'} />}
      <Text style={[s.btnText, outline && { color: colors.brand }]}>{label}</Text>
    </Pressable>
  );
}

export function SectionTitle({ title, right, onRight }: { title: string; right?: string; onRight?: () => void }) {
  return (
    <View style={s.secRow}>
      <Text style={s.secTitle}>{title}</Text>
      {right && (
        <Pressable onPress={onRight} hitSlop={8}>
          <Text style={s.secRight}>{right}</Text>
        </Pressable>
      )}
    </View>
  );
}

export const s = StyleSheet.create({
  card: { backgroundColor: colors.card, borderRadius: 18, padding: 16, ...shadow },
  empty: { alignItems: 'center', gap: 8, paddingVertical: 28 },
  emptyTitle: { fontSize: 16, fontWeight: '800', color: colors.text, textAlign: 'center' },
  emptySub: { fontSize: 14, color: colors.textSub, textAlign: 'center', lineHeight: 20 },
  mainBtn: { marginTop: 8, backgroundColor: colors.brand, paddingHorizontal: 20, paddingVertical: 12, borderRadius: 12 },
  mainBtnText: { fontSize: 15, fontWeight: '700', color: '#fff' },
  btn: { flexDirection: 'row', gap: 6, borderRadius: 14, paddingVertical: 15, alignItems: 'center', justifyContent: 'center' },
  btnFill: { backgroundColor: colors.brand },
  btnOutline: { backgroundColor: colors.card, borderWidth: 1, borderColor: colors.brand },
  btnText: { fontSize: 15, fontWeight: '700', color: '#fff' },
  secRow: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', marginTop: 6 },
  secTitle: { fontSize: 17, fontWeight: '800', color: colors.text },
  secRight: { fontSize: 14, fontWeight: '600', color: colors.brand },
});
