/* Hallmark · pre-emit critique: P5 H5 E5 S5 R5 V5
 * genre: modern-minimal · macrostructure: Native Content Flow · design-system: design.md
 */
import { useLocalSearchParams, useRouter } from 'expo-router';
import { useCallback, useEffect, useState } from 'react';
import { Pressable, RefreshControl, ScrollView, StyleSheet, Text, View } from 'react-native';

import { AppScreen } from '@/components/app-screen';
import { SectionHeader } from '@/components/section-header';
import { EmotionTrendChart } from '@/features/emotion/emotion-trend-chart';
import { useAuth } from '@/features/auth/auth-context';
import { NotificationBell } from '@/features/notifications/notification-bell';
import { colors, fonts, radius, spacing, type } from '@/theme/tokens';
import { progressService, type ProgressData } from './progress.service';
import type { StoredStressPredictionDetail } from '@/features/stress/stress.types';

function total(points: { value: number }[] | undefined) {
  return points?.reduce((sum, point) => sum + point.value, 0) ?? 0;
}

function format(value: number, digits = 0) {
  return new Intl.NumberFormat('vi-VN', { maximumFractionDigits: digits }).format(value);
}

function average(points: { value: number; count?: number }[] | undefined) {
  if (!points?.length) return null;
  const totalCount = points.reduce((sum, point) => sum + (point.count ?? 1), 0);
  return points.reduce((sum, point) => sum + point.value * (point.count ?? 1), 0) / totalCount;
}

function stressLabel(prediction: StoredStressPredictionDetail) {
  if (prediction.relativeLevel === 'ABOVE_NORMAL') return 'Cao hơn mức thường thấy';
  if (prediction.relativeLevel === 'BELOW_NORMAL') return 'Thấp hơn mức thường thấy';
  return 'Trong mức thường thấy';
}

function weeklyStress(predictions: StoredStressPredictionDetail[]) {
  const groups = new Map<string, StoredStressPredictionDetail[]>();
  predictions.forEach((prediction) => {
    const day = new Date(`${prediction.featureDate}T12:00:00`);
    day.setDate(day.getDate() - ((day.getDay() + 6) % 7));
    const key = day.toISOString().slice(0, 10);
    groups.set(key, [...(groups.get(key) ?? []), prediction]);
  });
  return [...groups.entries()].sort(([left], [right]) => left.localeCompare(right)).map(([start, values]) => ({
    start, count: values.length, average: values.reduce((sum, value) => sum + value.stressScore, 0) / values.length,
  }));
}

export function ProgressScreen() {
  const { session } = useAuth();
  const router = useRouter();
  const { date } = useLocalSearchParams<{ date?: string }>();
  const [data, setData] = useState<ProgressData | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(false);

  const load = useCallback(async () => {
    if (!session?.accessToken) return;
    setError(false);
    try {
      setData(await progressService.get(session.accessToken));
    } catch {
      setError(true);
    } finally {
      setLoading(false);
    }
  }, [session?.accessToken]);

  useEffect(() => { void load(); }, [load]);

  const steps = total(data?.currentHealth.STEP_COUNT);
  const sleep = total(data?.currentHealth.SLEEP_SESSION);
  const exercise = total(data?.currentHealth.EXERCISE_SESSION);
  const weeklySleepBaseline = average(data?.currentHealth.SLEEP_SESSION);
  const weeklyStepsBaseline = average(data?.currentHealth.STEP_COUNT);
  const dailyPredictions = data?.stressPredictions.slice(0, 7) ?? [];
  const weeklyPredictions = weeklyStress(data?.stressPredictions ?? []);
  const daily = new Map<string, { emotion?: { averageScore: number | null; count: number }; steps?: number; sleep?: number; stress?: StoredStressPredictionDetail }>();
  const rowFor = (day: string) => { const row = daily.get(day) ?? {}; daily.set(day, row); return row; };
  data?.dailyEmotion.forEach((point) => { rowFor(point.periodStart.slice(0, 10)).emotion = point; });
  data?.dailyHealth.STEP_COUNT?.forEach((point) => { rowFor(point.periodStart.slice(0, 10)).steps = point.value; });
  data?.dailyHealth.SLEEP_SESSION?.forEach((point) => { rowFor(point.periodStart.slice(0, 10)).sleep = point.value; });
  data?.stressPredictions.forEach((point) => { rowFor(point.featureDate).stress = point; });
  const dailyRows = [...daily.entries()].sort(([left], [right]) => right.localeCompare(left));
  const trendItems = [
    { label: 'Giấc ngủ', value: sleep ? `${format(sleep / 60, 1)} giờ` : 'Chưa có', detail: 'Tổng thời lượng trong 7 ngày gần nhất' },
    { label: 'Hoạt động', value: `${format(steps)} bước`, detail: exercise ? `${format(exercise)} phút vận động đã đồng bộ` : 'Chưa có dữ liệu vận động' },
    { label: 'Check-in cảm xúc', value: `${format(data?.currentCheckIns ?? 0)} lần`, detail: data?.previousCheckIns ? `Tuần trước: ${format(data.previousCheckIns)} lần` : 'Chưa đủ dữ liệu để so sánh' },
  ];

  return (
    <AppScreen>
      <ScrollView
        contentContainerStyle={styles.content}
        refreshControl={<RefreshControl onRefresh={() => { setLoading(true); void load(); }} refreshing={loading} tintColor={colors.brand} />}
        showsVerticalScrollIndicator={false}
      >
        <View style={styles.headingRow}><View style={styles.headingCopy}><Text style={styles.date}>7 NGÀY GẦN NHẤT</Text><Text accessibilityRole="header" style={styles.title}>Theo dõi sức khỏe của bạn</Text></View><NotificationBell /></View>
        <Text style={styles.intro}>Nhìn vào các thay đổi theo thời gian, thay vì đánh giá một ngày đơn lẻ.</Text>

        {error ? <View style={styles.notice}><Text style={styles.noticeTitle}>Chưa tải được tiến trình</Text><Text style={styles.noticeText}>Kéo xuống để thử lại. Dữ liệu gốc của bạn không bị ảnh hưởng.</Text></View> : null}

        <View style={styles.rule} />
        <SectionHeader actionLabel="Xem lịch" onAction={() => router.push({ pathname: '/journal-history', params: { returnTo: '/(tabs)/progress' } })} title="Cảm xúc" />
        <View style={styles.chartCard}>
          <EmotionTrendChart points={data?.emotionTrends ?? []} />
          <Text style={styles.caption}>{data?.currentCheckIns ?? 0} check-in trong tuần · Dữ liệu giúp bạn theo dõi, không dùng để chẩn đoán.</Text>
        </View>

        <View style={styles.rule} />
        <SectionHeader title="Chỉ số từng ngày" />
        <View style={styles.list}>
          {dailyRows.length ? dailyRows.map(([day, item], index) => <Pressable key={day} style={[styles.trend, index < dailyRows.length - 1 && styles.trendRule, date === day && styles.selectedDay]}>
            <Text style={styles.trendLabel}>{new Date(`${day}T12:00:00`).toLocaleDateString('vi-VN', { weekday: 'long', day: '2-digit', month: '2-digit' })}</Text>
            <Text style={styles.trendValue}>Cảm xúc: {item.emotion?.count ? `${item.emotion.averageScore ?? 0}/2 · ${item.emotion.count} check-in` : '—'} · AI: {item.stress ? `${item.stress.stressScore}/5` : '—'}</Text>
            <Text style={styles.trendDetail}>Bước: {item.steps === undefined ? '—' : format(item.steps)} · Ngủ: {item.sleep === undefined ? '—' : `${format(item.sleep / 60, 1)} giờ`}</Text>
          </Pressable>) : <View style={styles.trend}><Text style={styles.trendDetail}>Chưa có chỉ số theo ngày.</Text></View>}
        </View>

        <View style={styles.rule} />
        <SectionHeader title="Dự đoán AI theo ngày" />
        <View style={styles.list}>
          {dailyPredictions.length ? dailyPredictions.map((item, index) => <View key={item.id} style={[styles.trend, index < dailyPredictions.length - 1 && styles.trendRule]}>
            <Text style={styles.trendLabel}>{new Date(`${item.featureDate}T12:00:00`).toLocaleDateString('vi-VN', { weekday: 'short', day: '2-digit', month: '2-digit' })}</Text>
            <Text style={styles.trendValue}>Điểm stress ước lượng {item.stressScore}/5</Text>
            <Text style={styles.trendDetail}>{stressLabel(item)} · Độ tin cậy {Math.round(item.confidence * 100)}%</Text>
          </View>) : <View style={styles.trend}>
            <Text style={styles.trendLabel}>PMData</Text>
            <Text style={styles.trendDetail}>Chưa có đủ dữ liệu Health Connect để tạo ước lượng cho ngày gần nhất.</Text>
          </View>}
        </View>

        <View style={styles.rule} />
        <SectionHeader title="Sơ đồ dự đoán theo tuần" />
        <View style={styles.weekChart}>
          {weeklyPredictions.length ? weeklyPredictions.map((week) => <View key={week.start} style={styles.weekColumn}>
            <Text style={styles.weekValue}>{week.average.toFixed(1)}</Text>
            <View style={styles.weekTrack}><View style={[styles.weekFill, { height: `${Math.max(12, week.average * 20)}%` }]} /></View>
            <Text style={styles.weekLabel}>{new Date(`${week.start}T12:00:00`).toLocaleDateString('vi-VN', { day: '2-digit', month: '2-digit' })}</Text>
          </View>) : <Text style={styles.trendDetail}>Sơ đồ sẽ xuất hiện khi có dự đoán được lưu trong tuần.</Text>}
        </View>
        <Text style={styles.note}>Mỗi cột là điểm trung bình của các ngày có dự đoán trong tuần; đây không phải chẩn đoán.</Text>

        <View style={styles.rule} />
        <SectionHeader title="Baseline tuần" />
        <View style={styles.list}>
          <Trend label="Giấc ngủ" value={weeklySleepBaseline === null ? 'Chưa có' : `${format(weeklySleepBaseline / 60, 1)} giờ/ngày`} detail="Trung bình từ dữ liệu đã đồng bộ trong 7 ngày gần nhất" last={false} />
          <Trend label="Hoạt động" value={weeklyStepsBaseline === null ? 'Chưa có' : `${format(weeklyStepsBaseline)} bước/ngày`} detail="Trung bình từ dữ liệu đã đồng bộ trong 7 ngày gần nhất" last />
        </View>
        <Text style={styles.note}>Baseline tuần chỉ dùng để so sánh tiến triển của chính bạn; số ngày có dữ liệu có thể ít hơn 7.</Text>

        <View style={styles.rule} />
        <SectionHeader title="Xu hướng sức khỏe" />
        <View style={styles.list}>
          {trendItems.map((item, index) => <Trend key={item.label} {...item} last={index === trendItems.length - 1} />)}
        </View>
        <Text style={styles.note}>Các xu hướng chỉ hỗ trợ bạn theo dõi sức khỏe, không thay thế tư vấn y tế.</Text>

        <View style={styles.rule} />
        <SectionHeader actionLabel="Xem kế hoạch" onAction={() => router.push('/(tabs)/assessments')} title="Kế hoạch tự chăm sóc" />
        <View style={styles.list}>
          {data?.carePlans.length ? data.carePlans.map((plan, index) => {
            const value = plan.targetThisWeek ? Math.min(100, Math.round(plan.completedThisWeek * 100 / plan.targetThisWeek)) : 0;
            return <View key={plan.id} style={[styles.trend, index < data.carePlans.length - 1 && styles.trendRule]}><Text style={styles.trendLabel}>{plan.title}</Text><Text style={styles.trendValue}>{plan.completedThisWeek}/{plan.targetThisWeek} · {value}%</Text><Text style={styles.trendDetail}>Tiến độ tuần này được tính riêng cho kế hoạch.</Text></View>;
          }) : <View style={styles.trend}><Text style={styles.trendDetail}>Chưa có kế hoạch đang hoạt động.</Text></View>}
        </View>
      </ScrollView>
    </AppScreen>
  );
}

function Trend({ label, value, detail, last }: { label: string; value: string; detail: string; last: boolean }) {
  return <View style={[styles.trend, !last && styles.trendRule]}><Text style={styles.trendLabel}>{label}</Text><Text style={styles.trendValue}>{value}</Text><Text style={styles.trendDetail}>{detail}</Text></View>;
}

const styles = StyleSheet.create({
  content: { padding: spacing.page, paddingBottom: 36 },
  headingRow: { alignItems: 'center', flexDirection: 'row', gap: spacing.sm, justifyContent: 'space-between' },
  headingCopy: { flex: 1, minWidth: 0 },
  date: { color: colors.muted, fontFamily: fonts.semibold, fontSize: type.caption, letterSpacing: .7 },
  title: { color: colors.ink, fontFamily: fonts.bold, fontSize: type.title, letterSpacing: -.8, lineHeight: 38, marginTop: 4 },
  intro: { color: colors.muted, fontFamily: fonts.regular, fontSize: type.body, lineHeight: 23, marginTop: 10, maxWidth: 350 },
  rule: { backgroundColor: colors.line, height: StyleSheet.hairlineWidth, marginVertical: spacing.xl },
  chartCard: { backgroundColor: colors.brandSoft, borderColor: colors.line, borderRadius: radius.card, borderWidth: 1, marginTop: spacing.md, padding: spacing.md },
  caption: { borderTopColor: colors.line, borderTopWidth: StyleSheet.hairlineWidth, color: colors.muted, fontFamily: fonts.regular, fontSize: type.caption, lineHeight: 18, marginTop: spacing.md, paddingTop: spacing.md },
  list: { backgroundColor: colors.surfaceMuted, borderColor: colors.line, borderRadius: radius.card, borderWidth: 1, marginTop: spacing.md },
  trend: { padding: spacing.md },
  trendRule: { borderBottomColor: colors.line, borderBottomWidth: StyleSheet.hairlineWidth },
  selectedDay: { backgroundColor: colors.brandSoft },
  trendLabel: { color: colors.muted, fontFamily: fonts.semibold, fontSize: type.caption },
  trendValue: { color: colors.ink, fontFamily: fonts.bold, fontSize: 17, marginTop: 6 },
  trendDetail: { color: colors.muted, fontFamily: fonts.regular, fontSize: type.caption, marginTop: 4 },
  weekChart: { alignItems: 'flex-end', backgroundColor: colors.surfaceMuted, borderColor: colors.line, borderRadius: radius.card, borderWidth: 1, flexDirection: 'row', gap: spacing.sm, height: 168, justifyContent: 'space-around', marginTop: spacing.md, padding: spacing.md },
  weekColumn: { alignItems: 'center', flex: 1, gap: 5, height: '100%', justifyContent: 'flex-end' },
  weekTrack: { backgroundColor: colors.brandSoft, borderRadius: radius.input, flex: 1, justifyContent: 'flex-end', maxWidth: 34, overflow: 'hidden', width: '100%' },
  weekFill: { backgroundColor: colors.brand, borderRadius: radius.input, width: '100%' },
  weekValue: { color: colors.ink, fontFamily: fonts.bold, fontSize: 11 },
  weekLabel: { color: colors.muted, fontFamily: fonts.regular, fontSize: 10 },
  note: { color: colors.muted, fontFamily: fonts.regular, fontSize: 11, lineHeight: 16, marginTop: spacing.md },
  notice: { backgroundColor: colors.warningSoft, borderColor: colors.line, borderLeftColor: colors.warning, borderLeftWidth: 3, borderRadius: radius.card, borderWidth: 1, marginTop: spacing.lg, padding: spacing.md },
  noticeTitle: { color: colors.ink, fontFamily: fonts.semibold, fontSize: type.label },
  noticeText: { color: colors.muted, fontFamily: fonts.regular, fontSize: type.caption, lineHeight: 18, marginTop: 4 },
});
