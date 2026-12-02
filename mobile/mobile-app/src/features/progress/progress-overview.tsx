/* Hallmark · pre-emit critique: P5 H4 E4 S5 R5 V4
 * genre: modern-minimal · macrostructure: Native Content Flow · design-system: design.md
 */
import type { ReactNode } from 'react';
import { ActivityIndicator, Pressable, StyleSheet, Text, View } from 'react-native';
import { colors, fonts, radius, spacing, type } from '@/theme/tokens';
import { buildDailyProgress, formatNumber, totalHealth } from './progress-data';
import { ProgressMetricsChart } from './progress-metrics-chart';
import { ProgressDailyHistory } from './progress-daily-history';
import type { ProgressData } from './progress.service';

type Props = { data: ProgressData | null; loading: boolean; error: boolean; selectedDate?: string; headerAction?: ReactNode; onRetry: () => void; onViewJournal: () => void; onViewPlans: () => void; onViewHealth: () => void };
export function ProgressOverview({ data, loading, error, selectedDate, headerAction, onRetry, onViewJournal, onViewPlans, onViewHealth }: Props) {
  const rows = buildDailyProgress(data);
  const stats = [
    { label: 'Check-in cảm xúc', value: data ? formatNumber(data.currentCheckIns) : '—', unit: 'lần', detail: data?.previousCheckIns ? `Tuần trước: ${formatNumber(data.previousCheckIns)} lần` : 'Trong 7 ngày gần nhất' },
    ...([['STEP_COUNT', 'Bước chân', 'bước'], ['SLEEP_SESSION', 'Giấc ngủ', 'giờ'], ['EXERCISE_SESSION', 'Vận động', 'phút']] as const).map(([key, label, unit]) => {
      const value = totalHealth(data?.currentHealth[key]);
      return { label, value: value === null ? '—' : formatNumber(value), unit, detail: value === null ? 'Chưa có dữ liệu' : 'Trong 7 ngày gần nhất' };
    }),
  ];
  const hasData = rows.some((row) => row.emotion !== null || row.steps !== null || row.sleep !== null || row.exercise !== null || row.stress !== null);
  return <View style={styles.content}>
    <View style={styles.header}><View style={styles.heading}><Text style={styles.eyebrow}>NHÌN LẠI MỖI NGÀY</Text><Text accessibilityRole="header" style={styles.title}>Tiến triển của bạn</Text></View>{headerAction}</View>
    <Text style={styles.intro}>Hiểu cảm xúc và sức khỏe của bạn qua những thay đổi theo thời gian.</Text>
    {error && <View style={styles.notice}><Text style={styles.noticeTitle}>{data ? 'Chưa cập nhật được dữ liệu mới' : 'Chưa tải được tiến triển'}</Text><Text style={styles.description}>{data ? 'Bạn đang xem dữ liệu từ lần tải trước.' : 'Kiểm tra kết nối và thử tải lại.'}</Text><Pressable accessibilityRole="button" disabled={loading} onPress={onRetry} style={({ pressed }) => [styles.action, pressed && styles.pressed]}><Text style={styles.actionText}>{loading ? 'Đang tải…' : 'Thử lại'}</Text></Pressable></View>}
    {!data && loading ? <View accessibilityRole="progressbar" accessibilityLabel="Đang tải tiến triển" style={styles.loading}><ActivityIndicator color={colors.brand} /><Text style={styles.description}>Đang tải các chỉ số của bạn…</Text></View> : data ? <>
      <Text accessibilityRole="header" style={styles.summaryTitle}>Tổng quan 7 ngày</Text>
      <View style={styles.stats}>{stats.map((stat) => <View key={stat.label} style={styles.stat}><Text style={styles.statLabel}>{stat.label}</Text><View style={styles.statValueRow}><Text style={styles.statValue}>{stat.value}</Text><Text style={styles.statUnit}>{stat.unit}</Text></View><Text style={styles.statDetail}>{stat.detail}</Text></View>)}</View>
      {!hasData && <View style={styles.empty}><Text style={styles.noticeTitle}>Bắt đầu từ một ghi nhận nhỏ</Text><Text style={styles.description}>Ghi lại cảm xúc hoặc đồng bộ sức khỏe để nhìn thấy xu hướng của bạn.</Text><Pressable accessibilityRole="button" onPress={onViewHealth} style={({ pressed }) => [styles.action, pressed && styles.pressed]}><Text style={styles.actionText}>Kết nối dữ liệu sức khỏe</Text></Pressable></View>}
      <View style={styles.section}><ProgressMetricsChart rows={rows} /></View>
      <View style={styles.section}><ProgressDailyHistory key={selectedDate ?? 'history'} rows={rows} selectedDate={selectedDate} onViewJournal={onViewJournal} /></View>
      <View style={styles.section}>
        <Text accessibilityRole="header" style={styles.sectionTitle}>Kế hoạch tự chăm sóc</Text>
        <Text style={styles.description}>Từng việc nhỏ, đều đặn mỗi tuần.</Text>
        {data.carePlans.length ? data.carePlans.map((plan) => {
          const percent = plan.targetThisWeek > 0 ? Math.min(100, Math.max(0, plan.completedThisWeek / plan.targetThisWeek * 100)) : 0;
          return <View key={plan.id} style={styles.plan}><Text style={styles.noticeTitle}>{plan.title}</Text><Text style={styles.description}>{plan.completedThisWeek}/{plan.targetThisWeek} hoạt động tuần này</Text><View accessibilityRole="progressbar" accessibilityLabel={plan.title} accessibilityValue={{ min: 0, max: 100, now: Math.round(percent) }} style={styles.track}><View style={[styles.fill, { width: `${percent}%` }]} /></View></View>;
        }) : <Text style={styles.description}>Bạn chưa có kế hoạch đang hoạt động.</Text>}
        <Pressable accessibilityRole="button" onPress={onViewPlans} style={({ pressed }) => [styles.action, pressed && styles.pressed]}><Text style={styles.actionText}>Xem kế hoạch</Text></Pressable>
      </View>
    </> : null}
  </View>;
}
const styles = StyleSheet.create({
  content: { padding: spacing.page, paddingBottom: spacing.xxl, gap: spacing.sm }, header: { flexDirection: 'row', alignItems: 'center', gap: 12 }, heading: { flex: 1, gap: 6 }, eyebrow: { color: colors.brand, fontFamily: fonts.semibold, fontSize: 11, letterSpacing: .7 }, title: { color: colors.ink, fontFamily: fonts.semibold, fontSize: type.title, lineHeight: 38, letterSpacing: -.8 }, intro: { color: colors.muted, fontFamily: fonts.regular, fontSize: type.body, lineHeight: 23 }, summaryTitle: { color: colors.inkSoft, fontFamily: fonts.semibold, fontSize: type.label, marginTop: spacing.sm },
  stats: { flexDirection: 'row', flexWrap: 'wrap', gap: 12 }, stat: { flexGrow: 1, flexBasis: '45%', backgroundColor: colors.surface, borderWidth: 1, borderColor: colors.line, borderRadius: radius.card, padding: 12, gap: 8 }, statLabel: { color: colors.inkSoft, fontFamily: fonts.medium, fontSize: type.caption }, statValueRow: { flexDirection: 'row', flexWrap: 'wrap', alignItems: 'baseline', gap: 5 }, statValue: { color: colors.ink, fontFamily: fonts.semibold, fontSize: 25, lineHeight: 32 }, statUnit: { color: colors.muted, fontFamily: fonts.regular, fontSize: 11 }, statDetail: { color: colors.muted, fontFamily: fonts.regular, fontSize: 11, lineHeight: 17 },
  section: { marginTop: spacing.md, paddingTop: spacing.lg, borderTopWidth: 1, borderTopColor: colors.line, gap: spacing.sm }, sectionTitle: { color: colors.ink, fontFamily: fonts.semibold, fontSize: type.section, lineHeight: 28 }, description: { color: colors.muted, fontFamily: fonts.regular, fontSize: type.label, lineHeight: 20 }, loading: { paddingVertical: 64, alignItems: 'center', gap: 16 }, notice: { padding: spacing.md, backgroundColor: colors.warningSoft, borderRadius: radius.card, gap: 8 }, noticeTitle: { color: colors.ink, fontFamily: fonts.semibold, fontSize: type.body, lineHeight: 22 }, empty: { padding: spacing.md, backgroundColor: colors.brandSoft, borderRadius: radius.card, gap: 8 },
  action: { minHeight: 44, justifyContent: 'center', alignItems: 'center', paddingHorizontal: 12, borderRadius: radius.input, backgroundColor: colors.brandSoft }, actionText: { color: colors.brandDark, fontFamily: fonts.medium, fontSize: type.label }, pressed: { opacity: .7 }, plan: { paddingVertical: spacing.sm, gap: 8 }, track: { height: 6, backgroundColor: colors.line, borderRadius: radius.pill, overflow: 'hidden' }, fill: { height: '100%', backgroundColor: colors.brand, borderRadius: radius.pill },
});
