import { Ionicons } from '@expo/vector-icons';
import { useMemo, useState } from 'react';
import { FlatList, Linking, Pressable, ScrollView, StyleSheet, Text, View } from 'react-native';
import { BRAND_COLOR, PRICE_LABEL, type Shoe, SHOE_CATS, type ShoeCat, SHOES } from '@/data/shoes';
import { colors, shadow } from '@/lib/theme';

const shopUrl = (s: Shoe) =>
  `https://search.shopping.naver.com/search/all?query=${encodeURIComponent(`${s.brand} ${s.name}`)}`;

function Spec({ label, value }: { label: string; value: string }) {
  return (
    <View style={styles.spec}>
      <Text style={styles.specLabel}>{label}</Text>
      <Text style={styles.specValue}>{value}</Text>
    </View>
  );
}

function ShoeCard({ s }: { s: Shoe }) {
  const [open, setOpen] = useState(false);
  const tint = BRAND_COLOR[s.brand] ?? colors.text;
  return (
    <Pressable style={styles.card} onPress={() => setOpen((v) => !v)}>
      <View style={styles.cardTop}>
        <View style={[styles.mono, { backgroundColor: tint }]}>
          <Text style={styles.monoText}>{s.brand.slice(0, 2)}</Text>
        </View>
        <View style={{ flex: 1 }}>
          <Text style={styles.brand}>{s.brand}</Text>
          <Text style={styles.name}>{s.name}</Text>
        </View>
        <Ionicons name={open ? 'chevron-up' : 'chevron-down'} size={20} color={colors.textMuted} />
      </View>

      <View style={styles.tags}>
        {s.plate !== '없음' && (
          <Text style={[styles.tag, s.plate === '카본' ? styles.tagCarbon : styles.tagPlate]}>
            {s.plate === '카본' ? '카본 플레이트' : `${s.plate} 플레이트`}
          </Text>
        )}
        <Text style={styles.tag}>{s.forWhat}</Text>
        <Text style={styles.tagLight}>{PRICE_LABEL[s.price]}</Text>
      </View>

      {open && (
        <View style={styles.more}>
          <Text style={styles.note}>{s.note}</Text>
          <View style={styles.specs}>
            <Spec label="미드솔" value={s.foam} />
            <Spec label="드롭" value={s.drop != null ? `${s.drop}mm` : '-'} />
            <Spec label="무게" value={s.weight ? `약 ${s.weight}g` : '-'} />
          </View>
          <Pressable style={styles.shop} onPress={() => Linking.openURL(shopUrl(s))}>
            <Text style={styles.shopText}>가격 비교 보기</Text>
            <Ionicons name="open-outline" size={15} color={colors.brand} />
          </Pressable>
        </View>
      )}
    </Pressable>
  );
}

export default function ShoesScreen() {
  const [cat, setCat] = useState<ShoeCat | ''>('');
  const [brand, setBrand] = useState('');
  const brands = useMemo(() => [...new Set(SHOES.map((s) => s.brand))], []);
  const list = useMemo(
    () => SHOES.filter((s) => (!cat || s.cat === cat) && (!brand || s.brand === brand)),
    [cat, brand],
  );
  const catInfo = SHOE_CATS.find(([c]) => c === cat);

  const header = (
    <View>
      <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={styles.cats}>
        {[['', '전체', ''] as const, ...SHOE_CATS].map(([c, l]) => (
          <Pressable key={c || 'all'} style={[styles.cat, cat === c && styles.catOn]} onPress={() => setCat(c)}>
            <Text style={[styles.catText, cat === c && styles.catTextOn]}>{l}</Text>
          </Pressable>
        ))}
      </ScrollView>
      <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={styles.brands}>
        {brands.map((b) => (
          <Pressable key={b} style={[styles.brandChip, brand === b && styles.brandChipOn]} onPress={() => setBrand(brand === b ? '' : b)}>
            <Text style={[styles.brandChipText, brand === b && styles.brandChipTextOn]}>{b}</Text>
          </Pressable>
        ))}
      </ScrollView>
      <View style={styles.infoRow}>
        <Text style={styles.info}>{catInfo ? catInfo[2] : '용도별로 많이 신는 러닝화를 모았어요'}</Text>
        <Text style={styles.count}>
          <Text style={{ color: colors.brand }}>{list.length}</Text>개
        </Text>
      </View>
    </View>
  );

  return (
    <FlatList
      style={styles.screen}
      data={list}
      keyExtractor={(s) => s.brand + s.name}
      ListHeaderComponent={header}
      renderItem={({ item }) => (
        <View style={styles.item}>
          <ShoeCard s={item} />
        </View>
      )}
      ListEmptyComponent={<Text style={styles.empty}>조건에 맞는 러닝화가 없어요</Text>}
      ListFooterComponent={
        <Text style={styles.footer}>
          각 브랜드 공개 자료를 바탕으로 정리한 참고 정보예요. 무게는 남성 270mm 기준 대략값이며, 출시 시기·사이즈에
          따라 다를 수 있어요. 구매 전 매장에서 직접 신어 보는 것을 추천해요.
        </Text>
      }
      contentContainerStyle={styles.list}
    />
  );
}

const styles = StyleSheet.create({
  screen: { flex: 1, backgroundColor: colors.bg },
  list: { paddingBottom: 40 },
  cats: { gap: 8, paddingHorizontal: 16, paddingTop: 14 },
  cat: { paddingHorizontal: 16, paddingVertical: 10, borderRadius: 22, backgroundColor: colors.card, borderWidth: 1, borderColor: colors.border },
  catOn: { backgroundColor: colors.text, borderColor: colors.text },
  catText: { fontSize: 14, fontWeight: '600', color: colors.textSub },
  catTextOn: { color: '#fff' },
  brands: { gap: 6, paddingHorizontal: 16, paddingTop: 10 },
  brandChip: { paddingHorizontal: 12, paddingVertical: 6, borderRadius: 14, backgroundColor: colors.chip },
  brandChipOn: { backgroundColor: colors.brandSoft },
  brandChipText: { fontSize: 13, color: colors.textSub },
  brandChipTextOn: { color: colors.brand, fontWeight: '700' },
  infoRow: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', paddingHorizontal: 20, paddingTop: 16 },
  info: { flex: 1, fontSize: 14, color: colors.textSub },
  count: { fontSize: 14, fontWeight: '700', color: colors.textSub },
  item: { paddingHorizontal: 16, paddingTop: 12 },
  card: { backgroundColor: colors.card, borderRadius: 18, padding: 16, gap: 12, ...shadow },
  cardTop: { flexDirection: 'row', alignItems: 'center', gap: 12 },
  mono: { width: 46, height: 46, borderRadius: 14, alignItems: 'center', justifyContent: 'center' },
  monoText: { color: '#fff', fontSize: 14, fontWeight: '800' },
  brand: { fontSize: 13, color: colors.textMuted, fontWeight: '600' },
  name: { fontSize: 17, fontWeight: '800', color: colors.text, marginTop: 1 },
  tags: { flexDirection: 'row', flexWrap: 'wrap', gap: 6 },
  tag: { fontSize: 12, fontWeight: '600', color: colors.textSub, backgroundColor: colors.chip, paddingHorizontal: 8, paddingVertical: 4, borderRadius: 7, overflow: 'hidden' },
  tagCarbon: { color: '#fff', backgroundColor: '#1D2430' },
  tagPlate: { color: colors.brand, backgroundColor: colors.brandSoft },
  tagLight: { fontSize: 12, color: colors.textMuted, paddingVertical: 4 },
  more: { gap: 12, borderTopWidth: 1, borderTopColor: colors.line, paddingTop: 12 },
  note: { fontSize: 14, color: colors.textSub, lineHeight: 21 },
  specs: { flexDirection: 'row', gap: 8 },
  spec: { flex: 1, backgroundColor: colors.bg, borderRadius: 12, padding: 10, gap: 3 },
  specLabel: { fontSize: 11, color: colors.textMuted },
  specValue: { fontSize: 13, fontWeight: '700', color: colors.text },
  shop: { flexDirection: 'row', alignItems: 'center', justifyContent: 'center', gap: 4, paddingVertical: 11, borderRadius: 12, borderWidth: 1, borderColor: colors.brand },
  shopText: { fontSize: 14, fontWeight: '700', color: colors.brand },
  empty: { textAlign: 'center', color: colors.textMuted, paddingVertical: 50 },
  footer: { fontSize: 12, color: colors.textMuted, lineHeight: 18, paddingHorizontal: 20, paddingTop: 24 },
});
