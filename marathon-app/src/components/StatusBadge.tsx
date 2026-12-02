import { StyleSheet, Text } from 'react-native';
import { registrationStatus, statusLabel } from '@/lib/date';
import { colors } from '@/lib/theme';

export function StatusBadge({ registration }: { registration: { start: string; end: string } }) {
  const s = registrationStatus(registration);
  return <Text style={[styles.badge, styles[s.kind]]}>{statusLabel(s)}</Text>;
}

const styles = StyleSheet.create({
  badge: {
    alignSelf: 'flex-start',
    fontSize: 12,
    fontWeight: '600',
    paddingHorizontal: 8,
    paddingVertical: 2,
    borderRadius: 6,
    overflow: 'hidden',
  },
  before: { backgroundColor: colors.beforeBg, color: colors.beforeText },
  open: { backgroundColor: colors.openBg, color: colors.openText },
  urgent: { backgroundColor: colors.urgentBg, color: colors.urgentText },
  closed: { backgroundColor: colors.closedBg, color: colors.textMuted },
});
