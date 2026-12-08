// 시도 타일 지도: 완주한 지역을 칠해서 보여 준다 (러닝 결산 카드용, 대략적인 위치 배치)
import { StyleSheet, Text, View } from 'react-native';

// [시도, 줄, 칸]
const TILES: [string, number, number][] = [
  ['인천', 0, 0], ['서울', 0, 1], ['강원', 0, 2],
  ['경기', 1, 0], ['충북', 1, 1], ['경북', 1, 2],
  ['충남', 2, 0], ['세종', 2, 1], ['대구', 2, 2], ['울산', 2, 3],
  ['전북', 3, 0], ['대전', 3, 1], ['경남', 3, 2], ['부산', 3, 3],
  ['광주', 4, 0], ['전남', 4, 1],
  ['제주', 5, 0],
];
const COLS = 4;
const ROWS = 6;

export function RegionTileMap({
  counts,
  size = 44,
  gap = 4,
  on,
  off,
  onText,
  offText,
}: {
  counts: Record<string, number>;
  size?: number;
  gap?: number;
  on: string;
  off: string;
  onText: string;
  offText: string;
}) {
  return (
    <View style={{ width: COLS * size + (COLS - 1) * gap, height: ROWS * size + (ROWS - 1) * gap }}>
      {TILES.map(([name, r, c]) => {
        const n = counts[name] ?? 0;
        return (
          <View
            key={name}
            style={[st.tile, { left: c * (size + gap), top: r * (size + gap), width: size, height: size, backgroundColor: n ? on : off }]}
          >
            <Text style={[st.name, { color: n ? onText : offText }]}>{name}</Text>
            {n > 0 && <Text style={[st.n, { color: onText }]}>{n}</Text>}
          </View>
        );
      })}
    </View>
  );
}

const st = StyleSheet.create({
  tile: { position: 'absolute', borderRadius: 9, alignItems: 'center', justifyContent: 'center' },
  name: { fontSize: 11, fontWeight: '800' },
  n: { fontSize: 10, fontWeight: '900', marginTop: 1 },
});
