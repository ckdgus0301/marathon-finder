import { useState } from 'react';
import { KeyboardAvoidingView, Platform, Pressable, ScrollView, StyleSheet, Text, View } from 'react-native';
import { FinisherCardTool } from '@/components/calc/FinisherCard';
import { CalorieTool, HeartTool, PaceTool, PredictTool } from '@/components/calc/tools';
import { colors } from '@/lib/theme';

const TOOLS = [
  ['pace', '페이스', PaceTool],
  ['kcal', '칼로리', CalorieTool],
  ['predict', '기록 예측', PredictTool],
  ['heart', '심박 존', HeartTool],
  ['card', '완주 카드', FinisherCardTool],
] as const;

type Key = (typeof TOOLS)[number][0];

export default function CalcScreen() {
  const [key, setKey] = useState<Key>('pace');
  const Tool = TOOLS.find(([k]) => k === key)![2];

  return (
    <KeyboardAvoidingView style={{ flex: 1 }} behavior={Platform.OS === 'ios' ? 'padding' : undefined}>
      <ScrollView style={styles.screen} contentContainerStyle={styles.content} keyboardShouldPersistTaps="handled">
        <View style={styles.grid}>
          {TOOLS.map(([k, label], i) => {
            const on = k === key;
            return (
              <Pressable
                key={k}
                onPress={() => setKey(k)}
                style={[styles.cell, i < TOOLS.length - 1 && styles.cellR, on && styles.cellOn]}
              >
                <Text style={[styles.cellText, on && styles.cellTextOn]} numberOfLines={1} adjustsFontSizeToFit>
                  {label}
                </Text>
              </Pressable>
            );
          })}
        </View>
        <Tool key={key} />
      </ScrollView>
    </KeyboardAvoidingView>
  );
}

const styles = StyleSheet.create({
  screen: { flex: 1, backgroundColor: colors.bg },
  content: { padding: 16, gap: 16, paddingBottom: 60 },
  grid: {
    flexDirection: 'row',
    borderRadius: 16,
    borderWidth: 1,
    borderColor: '#D5E3FB',
    backgroundColor: colors.card,
    overflow: 'hidden',
  },
  cell: { flex: 1, height: 52, alignItems: 'center', justifyContent: 'center', paddingHorizontal: 4 },
  cellR: { borderRightWidth: 1, borderRightColor: '#D5E3FB' },
  cellOn: { backgroundColor: colors.brand },
  cellText: { fontSize: 14, fontWeight: '600', color: colors.brand },
  cellTextOn: { color: '#fff', fontWeight: '800' },
});
