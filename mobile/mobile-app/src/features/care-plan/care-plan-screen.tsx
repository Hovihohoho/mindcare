import Ionicons from '@expo/vector-icons/Ionicons';
import * as Linking from 'expo-linking';
import { useCallback, useEffect, useMemo, useState } from 'react';
import { ActivityIndicator, Pressable, RefreshControl, ScrollView, StyleSheet, Text, View } from 'react-native';

import { AppScreen } from '@/components/app-screen';
import { ActionButton } from '@/components/buttons';
import { DataFeedback, SkeletonList } from '@/components/data-states';
import { useAuth } from '@/features/auth/auth-context';
import { colors, fonts, radius, spacing, type } from '@/theme/tokens';
import { carePlanService, type CarePlan, type CarePlanRecommendation, type CarePlanTemplate } from './care-plan.service';

const goalLabels = { REDUCE_STRESS: 'Giảm căng thẳng', IMPROVE_SLEEP: 'Ngủ tốt hơn', MANAGE_ANXIETY: 'Quản lý lo âu', BUILD_BALANCE: 'Xây dựng cân bằng' } as const;
function percent(plan: CarePlan) { return plan.targetThisWeek ? Math.min(100, Math.round(plan.completedThisWeek * 100 / plan.targetThisWeek)) : 0; }
function localDate() { const date = new Date(); return `${date.getFullYear()}-${String(date.getMonth() + 1).padStart(2, '0')}-${String(date.getDate()).padStart(2, '0')}`; }

export default function CarePlanScreen() {
  const { session } = useAuth();
  const [plans, setPlans] = useState<CarePlan[]>([]);
  const [templates, setTemplates] = useState<CarePlanTemplate[]>([]);
  const [recommendations, setRecommendations] = useState<CarePlanRecommendation[]>([]);
  const [selectedId, setSelectedId] = useState<string>();
  const [selectedCode, setSelectedCode] = useState<string>();
  const [adding, setAdding] = useState(false);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState('');

  const load = useCallback(async () => {
    if (!session?.accessToken) return;
    setError('');
    try {
      const [nextPlans, nextTemplates, nextRecommendations] = await Promise.all([
        carePlanService.list(session.accessToken), carePlanService.templates(session.accessToken), carePlanService.recommendations(session.accessToken),
      ]);
      setPlans(nextPlans); setTemplates(nextTemplates); setRecommendations(nextRecommendations);
    } catch (caught) { setError(caught instanceof Error ? caught.message : 'Không thể tải kế hoạch tự chăm sóc.'); }
    finally { setLoading(false); }
  }, [session?.accessToken]);
  useEffect(() => { void load(); }, [load]);

  const active = plans.filter((plan) => plan.status === 'ACTIVE');
  const paused = plans.filter((plan) => plan.status === 'PAUSED');
  const selected = plans.find((plan) => plan.id === selectedId);
  const activeCodes = useMemo(() => new Set(active.map((plan) => plan.templateCode)), [active]);
  const chosenTemplate = templates.find((template) => template.templateCode === selectedCode) ?? templates[0];

  const apply = async () => {
    if (!session?.accessToken || !chosenTemplate || saving || active.length >= 2 || activeCodes.has(chosenTemplate.templateCode)) return;
    setSaving(true);
    try {
      const created = await carePlanService.applyTemplate(session.accessToken, chosenTemplate.templateCode);
      setPlans((current) => [...current.filter((plan) => plan.id !== created.id), created]);
      setSelectedId(created.id); setAdding(false);
    } catch (caught) { setError(caught instanceof Error ? caught.message : 'Không thể thêm kế hoạch.'); }
    finally { setSaving(false); }
  };

  const changeStatus = async (planId: string, status: CarePlan['status']) => {
    if (!session?.accessToken || saving) return;
    setSaving(true);
    try {
      const changed = await carePlanService.status(session.accessToken, planId, status);
      setPlans((current) => current.map((plan) => plan.id === planId ? changed : plan));
      if (status !== 'ACTIVE') setSelectedId(undefined);
    } catch (caught) { setError(caught instanceof Error ? caught.message : 'Không thể cập nhật kế hoạch.'); }
    finally { setSaving(false); }
  };

  const toggle = async (plan: CarePlan, activityId: string, completed: boolean) => {
    if (!session?.accessToken || saving) return;
    setSaving(true);
    try {
      const updated = completed
        ? await carePlanService.undo(session.accessToken, plan.id, activityId, localDate())
        : await carePlanService.complete(session.accessToken, plan.id, activityId, localDate());
      setPlans((current) => current.map((item) => item.id === updated.id ? updated : item));
    } catch (caught) { setError(caught instanceof Error ? caught.message : 'Không thể cập nhật hoạt động.'); }
    finally { setSaving(false); }
  };

  if (loading) return <AppScreen><SkeletonList rows={4} /></AppScreen>;
  if (error && plans.length === 0 && !adding) return <AppScreen><DataFeedback actionLabel="Thử lại" description={error} kind="error" onAction={() => { setLoading(true); void load(); }} title="Chưa tải được kế hoạch" /></AppScreen>;

  return <AppScreen><ScrollView contentContainerStyle={styles.content} refreshControl={<RefreshControl onRefresh={() => { setLoading(true); void load(); }} refreshing={loading} tintColor={colors.brand} />} showsVerticalScrollIndicator={false}>
    {(selected || adding) && <Pressable accessibilityRole="button" onPress={() => { setSelectedId(undefined); setAdding(false); setError(''); }} style={styles.back}><Ionicons color={colors.brand} name="arrow-back" size={19} /><Text style={styles.backText}>Quay lại kế hoạch của tôi</Text></Pressable>}
    <Text style={styles.eyebrow}>TỰ CHĂM SÓC</Text><Text accessibilityRole="header" style={styles.title}>{selected ? selected.title : adding ? 'Thêm kế hoạch' : 'Kế hoạch của tôi'}</Text>
    {error ? <Text style={styles.error}>{error}</Text> : null}

    {selected ? <>
      <Text style={styles.intro}>Mục tiêu: {goalLabels[selected.goal]}</Text>
      <View style={styles.card}><Text style={styles.muted}>Tiến độ tuần này · từ {selected.weekStartedOn}</Text><View style={styles.progressTop}><Text style={styles.progressValue}>{selected.completedThisWeek}/{selected.targetThisWeek}</Text><Text style={styles.percent}>{percent(selected)}%</Text></View><View style={styles.track}><View style={[styles.fill, { width: `${percent(selected)}%` }]} /></View>{percent(selected) === 100 ? <Text style={styles.success}>Đã đạt mục tiêu tuần. Kế hoạch tiếp tục; tiến độ tính lại vào thứ Hai.</Text> : null}{selected.sourceUrl ? <Pressable onPress={() => void Linking.openURL(selected.sourceUrl!)} style={styles.source}><Text style={styles.sourceText}>Nguồn kế hoạch</Text><Ionicons color={colors.brand} name="open-outline" size={15} /></Pressable> : null}</View>
      {selected.activities.map((item) => <View key={item.id} style={styles.card}><Text style={styles.activityTitle}>{item.title}</Text><Text style={styles.activityDetail}>{item.shortDescription}</Text><Text style={styles.activityDetail}>Mục tiêu tuần: {item.targetPerWeek} lần · Đã thực hiện: {item.completedThisWeek}/{item.targetPerWeek}</Text>{item.completedThisWeek >= item.targetPerWeek ? <Text style={styles.success}>Đã đạt mục tiêu hoạt động tuần này</Text> : null}<Pressable accessibilityLabel={item.completedToday ? 'Bỏ đánh dấu hôm nay' : 'Đánh dấu đã làm hôm nay'} disabled={saving} onPress={() => void toggle(selected, item.id, item.completedToday)} style={[styles.completeButton, item.completedToday && styles.checked]}>{saving ? <ActivityIndicator color={colors.accentInk} /> : <><Ionicons color={item.completedToday ? colors.accentInk : colors.brand} name={item.completedToday ? 'checkmark-circle' : 'ellipse-outline'} size={19} /><Text style={[styles.completeText, item.completedToday && styles.checkedText]}>{item.completedToday ? 'Đã làm hôm nay' : 'Đánh dấu đã làm hôm nay'}</Text></>}</Pressable><View style={styles.instructions}><Text style={styles.instructionsTitle}>Cách thực hiện</Text><Text style={styles.activityDetail}>{item.instructions}</Text>{item.evidenceSourceTitle ? <Text style={styles.activityDetail}>Nguồn: {item.evidenceSourceTitle}</Text> : null}{item.evidenceSourceUrl ? <Pressable onPress={() => void Linking.openURL(item.evidenceSourceUrl!)}><Text style={styles.link}>Mở nguồn chính thức ↗</Text></Pressable> : null}</View></View>)}
      <ActionButton label="Tạm dừng kế hoạch" loading={saving} onPress={() => void changeStatus(selected.id, 'PAUSED')} tone="secondary" />
    </> : adding ? <>
      <Text style={styles.intro}>Chọn kế hoạch và xem hướng dẫn hoạt động trước khi áp dụng.</Text>
      {recommendations.map((item) => <View key={item.templateCode} style={styles.card}><Text style={styles.activityDetail}>{item.message}</Text></View>)}
      {active.length >= 2 ? <Text style={styles.limit}>Bạn đang có tối đa 2 kế hoạch đang hoạt động. Hãy tạm dừng một kế hoạch trước khi thêm kế hoạch mới.</Text> : null}
      {templates.map((item) => { const inUse = activeCodes.has(item.templateCode); return <Pressable key={item.templateCode} disabled={inUse || active.length >= 2} onPress={() => setSelectedCode(item.templateCode)} style={[styles.card, selectedCode === item.templateCode && styles.selected, (inUse || active.length >= 2) && styles.disabled]}><View style={styles.row}><Ionicons color={colors.brand} name="flag-outline" size={22} />{inUse ? <Text style={styles.success}>Đang sử dụng</Text> : null}</View><Text style={styles.templateTitle}>{item.title}</Text><Text style={styles.activityDetail}>{item.description}</Text><Text style={styles.muted}>{item.activities.length} hoạt động · phiên bản {item.templateVersion}</Text></Pressable>; })}
      {chosenTemplate ? <View style={styles.card}><Text style={styles.templateTitle}>Hoạt động trong kế hoạch</Text>{chosenTemplate.activities.map((item) => <View key={item.activityCode} style={styles.instructions}><Text style={styles.activityTitle}>{item.title} · {item.targetPerWeek} lần/tuần</Text><Text style={styles.activityDetail}>{item.shortDescription}</Text><Text style={styles.activityDetail}>{item.instructions}</Text><Text style={styles.muted}>Nguồn: {item.evidenceSourceTitle}</Text></View>)}<Text style={styles.muted}>{chosenTemplate.limitation}</Text><ActionButton disabled={active.length >= 2 || activeCodes.has(chosenTemplate.templateCode)} label={activeCodes.has(chosenTemplate.templateCode) ? 'Đang sử dụng' : 'Áp dụng kế hoạch'} loading={saving} onPress={() => void apply()} /></View> : <DataFeedback kind="empty" title="Chưa có kế hoạch mẫu" description="Các kế hoạch mẫu sẽ xuất hiện tại đây." />}
    </> : <>
      <Text style={styles.intro}>Theo dõi riêng tiến độ của tối đa hai kế hoạch đang hoạt động.</Text>
      <ActionButton icon="add" label="Thêm kế hoạch" disabled={active.length >= 2} onPress={() => { setSelectedCode(undefined); setAdding(true); }} />
      {active.length >= 2 ? <Text style={styles.limit}>Bạn đang có tối đa 2 kế hoạch đang hoạt động. Hãy tạm dừng một kế hoạch trước khi thêm kế hoạch mới.</Text> : null}
      {!active.length ? <DataFeedback kind="empty" title="Chưa có kế hoạch hoạt động" description="Thêm kế hoạch để bắt đầu." /> : active.map((plan) => <Pressable key={plan.id} onPress={() => setSelectedId(plan.id)} style={styles.card}><Text style={styles.muted}>{goalLabels[plan.goal]}</Text><Text style={styles.templateTitle}>{plan.title}</Text><Text style={styles.activityTitle}>{plan.completedThisWeek}/{plan.targetThisWeek} · {percent(plan)}%</Text><View style={styles.track}><View style={[styles.fill, { width: `${percent(plan)}%` }]} /></View>{plan.sourceTitle ? <Text style={styles.link}>Nguồn: {plan.sourceTitle}</Text> : null}<Text style={styles.link}>{percent(plan) === 100 ? 'Đã đạt mục tiêu tuần · ' : ''}Xem kế hoạch →</Text></Pressable>)}
      {paused.length ? <><Text style={styles.sectionTitle}>Đang tạm dừng</Text>{paused.map((plan) => <View key={plan.id} style={styles.paused}><Text style={styles.activityTitle}>{plan.title}</Text><ActionButton label="Tiếp tục" disabled={active.length >= 2 || saving} loading={saving} onPress={() => void changeStatus(plan.id, 'ACTIVE')} tone="secondary" /></View>)}</> : null}
    </>}
  </ScrollView></AppScreen>;
}

const styles = StyleSheet.create({
  content: { gap: spacing.md, padding: spacing.page, paddingBottom: 40 }, back: { alignItems: 'center', flexDirection: 'row', gap: spacing.xs, minHeight: 40 }, backText: { color: colors.brand, fontFamily: fonts.semibold, fontSize: type.label }, eyebrow: { color: colors.muted, fontFamily: fonts.semibold, fontSize: type.caption, letterSpacing: .7 }, title: { color: colors.ink, fontFamily: fonts.bold, fontSize: type.title, letterSpacing: -.8, lineHeight: 38 }, intro: { color: colors.muted, fontFamily: fonts.regular, fontSize: type.body, lineHeight: 23 }, error: { color: colors.danger, fontFamily: fonts.medium, fontSize: type.caption }, card: { backgroundColor: colors.surface, borderColor: colors.line, borderRadius: radius.card, borderWidth: 1, gap: spacing.sm, padding: spacing.md }, progressTop: { alignItems: 'center', flexDirection: 'row', justifyContent: 'space-between' }, muted: { color: colors.muted, fontFamily: fonts.regular, fontSize: type.caption }, progressValue: { color: colors.ink, fontFamily: fonts.bold, fontSize: 28 }, percent: { color: colors.brandDark, fontFamily: fonts.bold, fontSize: type.cardTitle }, track: { backgroundColor: colors.surfaceMuted, borderRadius: radius.pill, height: 9, overflow: 'hidden' }, fill: { backgroundColor: colors.brand, borderRadius: radius.pill, height: '100%' }, success: { color: colors.brandDark, fontFamily: fonts.semibold, fontSize: type.caption }, source: { alignItems: 'center', alignSelf: 'flex-start', flexDirection: 'row', gap: spacing.xxs, minHeight: 30 }, sourceText: { color: colors.brand, fontFamily: fonts.semibold, fontSize: type.caption }, activityTitle: { color: colors.ink, fontFamily: fonts.semibold, fontSize: type.body }, activityDetail: { color: colors.muted, fontFamily: fonts.regular, fontSize: type.label, lineHeight: 21 }, completeButton: { alignItems: 'center', alignSelf: 'flex-start', borderColor: colors.brand, borderRadius: radius.pill, borderWidth: 1, flexDirection: 'row', gap: spacing.xs, minHeight: 42, paddingHorizontal: spacing.md }, completeText: { color: colors.brand, fontFamily: fonts.semibold, fontSize: type.caption }, checked: { backgroundColor: colors.brand }, checkedText: { color: colors.accentInk }, instructions: { backgroundColor: colors.surfaceMuted, borderRadius: radius.input, gap: spacing.xs, padding: spacing.sm }, instructionsTitle: { color: colors.ink, fontFamily: fonts.semibold, fontSize: type.label }, link: { color: colors.brand, fontFamily: fonts.semibold, fontSize: type.caption }, row: { alignItems: 'center', flexDirection: 'row', justifyContent: 'space-between' }, templateTitle: { color: colors.ink, fontFamily: fonts.semibold, fontSize: type.cardTitle }, selected: { backgroundColor: colors.brandSoft, borderColor: colors.brand, borderWidth: 2 }, disabled: { opacity: .55 }, limit: { backgroundColor: colors.warningSoft, borderRadius: radius.input, color: colors.warning, fontFamily: fonts.medium, fontSize: type.caption, lineHeight: 19, padding: spacing.md }, sectionTitle: { color: colors.ink, fontFamily: fonts.semibold, fontSize: type.section }, paused: { alignItems: 'center', flexDirection: 'row', justifyContent: 'space-between' },
});
