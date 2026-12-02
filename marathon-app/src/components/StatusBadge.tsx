import { StyleSheet, Text } from 'react-native';
import { registrationStatus, statusLabel } from '@/lib/date';
import { colors } from '@/lib/theme';

export function StatusBadge({ registrationEnd }: { registrationEnd: string }) {
  const status = registrationStatus(registrationEnd);
  return <Text style={[styles.badge, styles[status.kind]]}>{statusLabel(status)}</Text>;
}

const styles = StyleSheet.create({
  badge: {
    fontSize: 12,
    paddingHorizontal: 8,
    paddingVertical: 2,
    borderRadius: 8,
    overflow: 'hidden',
  },
  open: { backgroundColor: colors.openBg, color: colors.openText },
  urgent: { backgroundColor: colors.urgentBg, color: colors.urgentText },
  closed: { backgroundColor: colors.closedBg, color: colors.textMuted },
});
