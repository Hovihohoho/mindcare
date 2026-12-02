import { useState } from 'react';
import { Pressable, StyleSheet, Text, View } from 'react-native';
import { colors, fonts, radius, spacing, type } from '@/theme/tokens';
import { displayDate, type DailyProgress } from './progress-data';
import { metricText } from './progress-metrics-chart';

const PAGE_SIZE = 7;
export function ProgressDailyHistory({ rows, selectedDate, onViewJournal }: { rows: DailyProgress[]; selectedDate?: string; onViewJournal: () => void }) {
  const descending = [...rows].reverse();
  const initialIndex = descending.findIndex((row) => row.date === selectedDate);
  const [page, setPage] = useState(Math.max(0, Math.floor(initialIndex / PAGE_SIZE)));
  const pages = Math.max(1, Math.ceil(rows.length / PAGE_SIZE));
  const current = Math.min(page, pages - 1);
  const visible = descending.slice(current * PAGE_SIZE, (current + 1) * PAGE_SIZE);
  const hasData = rows.some((row) => row.emotion !== null || row.steps !== null || row.sleep !== null || row.exercise !== null || row.stress !== null);
  return <View style={styles.section}>
    <View style={styles.heading}><Text style={styles.eyebrow}>LỊCH SỬ THEO NGÀY</Text><Text accessibilityRole="header" style={styles.title}>Chỉ số của bạn</Text><Text style={styles.description}>Cảm xúc, sức khỏe và dự đoán AI trong cùng một ngày.</Text></View>
    <View style={styles.list}>{hasData ? visible.map((row) => <View key={row.date} style={[styles.day, row.date === selectedDate && styles.selected]}>
      <View style={styles.dateRow}><Text style={styles.date}>{displayDate(row.date, true)}</Text>{row.checkIns > 0 && <Text style={styles.count}>{row.checkIns} check-in</Text>}</View>
      <View style={styles.metrics}>{(['emotion', 'steps', 'sleep', 'exercise'] as const).map((key) => <View key={key} style={styles.metric}><Text style={styles.label}>{{ emotion: 'Cảm xúc', steps: 'Bước chân', sleep: 'Giấc ngủ', exercise: 'Vận động' }[key]}</Text><Text style={[styles.value, row[key] === null && styles.missing]}>{row[key] === null ? 'Chưa ghi nhận' : metricText(key, row[key])}</Text></View>)}</View>
      <View style={styles.prediction}><Text style={styles.label}>Dự đoán của AI</Text><Text style={[styles.predictionValue, row.stress === null && styles.missing]}>{metricText('stress', row.stress)}</Text></View>
    </View>) : <View style={styles.day}><Text style={styles.description}>Chưa có chỉ số theo ngày. Các ghi nhận mới sẽ xuất hiện tại đây.</Text></View>}</View>
    {hasData && <View style={styles.pagination}>
      <Pressable accessibilityRole="button" accessibilityLabel="Trang trước" accessibilityState={{ disabled: current === 0 }} disabled={current === 0} onPress={() => setPage(current - 1)} style={({ pressed }) => [styles.pageButton, current === 0 && styles.disabled, pressed && styles.pressed]}><Text style={styles.buttonText}>‹ Trước</Text></Pressable>
      <Text accessibilityLiveRegion="polite" style={styles.pageLabel}>Trang {current + 1}/{pages}</Text>
      <Pressable accessibilityRole="button" accessibilityLabel="Trang sau" accessibilityState={{ disabled: current === pages - 1 }} disabled={current === pages - 1} onPress={() => setPage(current + 1)} style={({ pressed }) => [styles.pageButton, current === pages - 1 && styles.disabled, pressed && styles.pressed]}><Text style={styles.buttonText}>Sau ›</Text></Pressable>
    </View>}
    <Pressable accessibilityRole="button" onPress={onViewJournal} style={({ pressed }) => [styles.journalButton, pressed && styles.pressed]}><Text style={styles.buttonText}>Mở lịch cảm xúc</Text></Pressable>
  </View>;
}
const styles = StyleSheet.create({
  section: { gap: spacing.sm }, heading: { gap: 4 }, eyebrow: { color: colors.brand, fontFamily: fonts.semibold, fontSize: 11, letterSpacing: .6 }, title: { color: colors.ink, fontFamily: fonts.semibold, fontSize: type.section, lineHeight: 28 }, description: { color: colors.muted, fontFamily: fonts.regular, fontSize: type.label, lineHeight: 20 },
  list: { borderTopColor: colors.line, borderTopWidth: 1 }, day: { paddingVertical: spacing.md, borderBottomWidth: 1, borderBottomColor: colors.line, gap: 12 }, selected: { backgroundColor: colors.brandSoft }, dateRow: { flexDirection: 'row', flexWrap: 'wrap', alignItems: 'center', justifyContent: 'space-between', gap: 4 }, date: { color: colors.ink, fontFamily: fonts.semibold, fontSize: type.label }, count: { color: colors.muted, fontFamily: fonts.regular, fontSize: 11 },
  metrics: { flexDirection: 'row', flexWrap: 'wrap', rowGap: 12 }, metric: { width: '50%', paddingRight: 8, gap: 3 }, label: { color: colors.muted, fontFamily: fonts.regular, fontSize: type.caption, lineHeight: 18 }, value: { color: colors.ink, fontFamily: fonts.medium, fontSize: type.label, lineHeight: 20 }, missing: { color: colors.muted, fontFamily: fonts.regular }, prediction: { paddingHorizontal: 12, paddingVertical: 8, backgroundColor: colors.surfaceMuted, borderRadius: radius.sm, gap: 2 }, predictionValue: { color: colors.ink, fontFamily: fonts.medium, fontSize: type.label, lineHeight: 20 },
  pagination: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', gap: 8 }, pageButton: { minHeight: 44, minWidth: 76, paddingHorizontal: 10, justifyContent: 'center', alignItems: 'center', borderWidth: 1, borderColor: colors.line, borderRadius: radius.sm, backgroundColor: colors.surface }, pageLabel: { color: colors.muted, fontFamily: fonts.regular, fontSize: type.caption }, buttonText: { color: colors.brandDark, fontFamily: fonts.medium, fontSize: type.label }, disabled: { opacity: .4 }, pressed: { opacity: .7 }, journalButton: { minHeight: 44, alignItems: 'center', justifyContent: 'center' },
});
