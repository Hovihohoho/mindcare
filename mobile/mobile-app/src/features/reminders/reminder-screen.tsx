import { useCallback, useState } from 'react';
import { useFocusEffect, useLocalSearchParams, usePathname, useRouter } from 'expo-router';
import { Pressable, ScrollView, StyleSheet, Switch, Text, TextInput, View } from 'react-native';

import { AppScreen } from '@/components/app-screen';
import { ScreenHeader } from '@/components/screen-header';
import { useAuth } from '@/features/auth/auth-context';
import { goBackOr } from '@/navigation/back-navigation';
import { ensurePushRegistered } from '@/features/notifications/push-registration';
import { healthConnectService } from '@/features/health/health-connect.service';
import type { HealthConnectSnapshot } from '@/features/health/health.types';
import { ApiClientError } from '@/services/api/api.client';
import { colors, fonts, radius, spacing, type } from '@/theme/tokens';
import { reminderService, type Reminder } from './reminder.service';

const labels = {
  DAILY_CHECK_IN: ['Check-in cảm xúc', 'Một lời nhắc nhẹ để ghi nhận cảm xúc trong ngày.'],
  SELF_CARE: ['Tự chăm sóc', 'Nhắc bạn dành thời gian cho kế hoạch của mình.'],
  STRESS_THREE_DAY: ['Theo dõi stress 3 ngày', 'Gửi lời hỏi thăm khi 3 ngày dữ liệu liên tiếp có tín hiệu stress cao'],
  STRESS_WEEKLY_SUMMARY: ['Tổng kết stress hàng tuần', 'Gửi lời mời xem lại các tín hiệu stress của tuần trước vào thứ Hai'],
} as const;

export function ReminderScreen() {
  const router = useRouter();
  const pathname = usePathname();
  const { returnTo } = useLocalSearchParams<{ returnTo?: string }>();
  const { session } = useAuth();
  const [items, setItems] = useState<Reminder[]>([]);
  const [draftTimes, setDraftTimes] = useState<Record<string, string>>({});
  const [error, setError] = useState('');
  const [healthSnapshot, setHealthSnapshot] = useState<HealthConnectSnapshot | null>(null);

  const load = useCallback(async () => {
    if (!session?.accessToken) return;
    try {
      const reminders = await reminderService.list(session.accessToken);
      setItems(reminders);
      setDraftTimes(Object.fromEntries(reminders.map((item) => [item.id, item.localTime.slice(0, 5)])));
      setHealthSnapshot(await healthConnectService.getSnapshot(session.user.id).catch(() => null));
      setError('');
    } catch (caught) {
      setError(pushErrorMessage(caught));
    }
  }, [session?.accessToken]);

  useFocusEffect(useCallback(() => { void load(); }, [load]));

  async function save(item: Reminder) {
    if (!session?.accessToken) return;
    setItems((values) => values.map((value) => value.id === item.id ? item : value));
    try {
      if (item.enabled) await ensurePushRegistered(session.accessToken);
      await reminderService.update(session.accessToken, item);
      setError('');
    } catch (caught) {
      await load();
      setError(pushErrorMessage(caught));
    }
  }

  function saveTime(item: Reminder) {
    const localTime = draftTimes[item.id]?.trim() ?? '';
    if (!/^([01]\d|2[0-3]):[0-5]\d$/.test(localTime)) {
      setError('Nhập giờ theo định dạng 24 giờ, ví dụ 08:30.');
      setDraftTimes((values) => ({ ...values, [item.id]: item.localTime.slice(0, 5) }));
      return;
    }
    if (localTime !== item.localTime.slice(0, 5)) void save({ ...item, localTime });
  }

  return (
    <AppScreen>
      <ScreenHeader onBack={() => goBackOr(returnTo, '/(tabs)/settings')} title="Nhắc nhở" />
      <ScrollView contentContainerStyle={styles.content}>
        <Text style={styles.intro}>Bạn quyết định khi nào MindCare được nhắc. Có thể tắt bất kỳ lúc nào.</Text>
        {error ? <Text style={styles.error}>{error}</Text> : null}
        {items.map((item) => (
          <View key={item.id}>
            {item.reminderType === 'DAILY_CHECK_IN' ? <Text style={styles.groupTitle}>Check-in cảm xúc</Text> : null}
            {item.reminderType === 'STRESS_THREE_DAY' ? <Text style={styles.groupTitle}>Thông báo tình trạng stress</Text> : null}
            {item.reminderType === 'SELF_CARE' ? <Text style={styles.groupTitle}>Tự chăm sóc</Text> : null}
          <View style={styles.card} key={item.id}>
            <View style={styles.row}>
              <View style={styles.flex}>
                <Text style={styles.title}>{labels[item.reminderType][0]}</Text>
                <Text style={styles.body}>{labels[item.reminderType][1]}</Text>
              </View>
              <Switch
                value={item.enabled}
                onValueChange={(enabled) => void save({ ...item, enabled })}
                trackColor={{ false: colors.lineStrong, true: colors.brand }}
              />
            </View>

            {item.reminderType === 'DAILY_CHECK_IN' ? (
              <View style={styles.adaptiveSection}>
                <View style={styles.row}>
                  <View style={styles.flex}>
                    <Text style={styles.label}>Theo giờ thức dậy</Text>
                    <Text style={styles.hint}>Ưu tiên phiên ngủ từ đồng hồ; giờ bên dưới là phương án dự phòng.</Text>
                  </View>
                  <Switch
                    disabled={!item.enabled}
                    value={item.adaptiveWakeEnabled}
                    onValueChange={(adaptiveWakeEnabled) => void save({ ...item, adaptiveWakeEnabled })}
                    trackColor={{ false: colors.lineStrong, true: colors.brand }}
                  />
                </View>
                {item.adaptiveWakeEnabled ? (
                  <View style={styles.wakeSetup}>
                    <Text style={styles.hint}>{wakeSyncStatus(healthSnapshot)}</Text>
                    <Text style={styles.hint}>Đồng hồ cần đồng bộ dữ liệu ngủ vào Google Health Connect trước; MindCare đọc dữ liệu từ đó.</Text>
                    <Pressable onPress={() => router.push({ pathname: '/health-connect', params: { returnTo: pathname } })}>
                      <Text style={styles.link}>Kiểm tra quyền Giấc ngủ và Đồng bộ nền</Text>
                    </Pressable>
                  </View>
                ) : null}
              </View>
            ) : null}

            <Text style={styles.label}>{item.adaptiveWakeEnabled ? 'Giờ dự phòng' : 'Thời điểm thông báo'}</Text>
            <View style={styles.timeRow}>
              <TextInput
                accessibilityLabel={`Giờ thông báo cho ${labels[item.reminderType][0]}`}
                editable={item.enabled}
                keyboardType="numbers-and-punctuation"
                maxLength={5}
                onBlur={() => saveTime(item)}
                onChangeText={(value) => setDraftTimes((values) => ({ ...values, [item.id]: value }))}
                placeholder="08:30"
                placeholderTextColor={colors.tertiary}
                style={[styles.timeInput, !item.enabled && styles.disabled]}
                value={draftTimes[item.id] ?? item.localTime.slice(0, 5)}
              />
              <Text style={styles.timeHint}>24 giờ</Text>
            </View>
          </View>
          </View>
        ))}
      </ScrollView>
    </AppScreen>
  );
}

function wakeSyncStatus(snapshot: HealthConnectSnapshot | null) {
  if (!snapshot) return 'Không kiểm tra được trạng thái Health Connect. Mở trang Health Connect để thử lại.';
  if (snapshot.availability === 'unsupported-platform') return 'Đồng bộ giờ thức dậy từ đồng hồ hiện cần thiết bị Android có Google Health Connect.';
  if (snapshot.availability !== 'available' || !snapshot.initialized) return 'Google Health Connect chưa sẵn sàng trên thiết bị này.';
  if (!snapshot.permissions.sleep) return 'Chưa cấp quyền đọc phiên ngủ trong Health Connect.';
  if (!snapshot.permissions.background) return 'Đồng bộ nền đang tắt; dữ liệu sẽ được cập nhật khi bạn mở ứng dụng hoặc đồng bộ thủ công.';
  return 'Đã bật quyền đọc phiên ngủ và đồng bộ nền. Nếu chưa thấy dữ liệu, hãy đồng bộ đồng hồ vào Health Connect rồi chọn “Đồng bộ ngay”.';
}

function pushErrorMessage(caught: unknown) {
  const code = caught instanceof Error ? caught.message : '';
  if (code === 'PUSH_REQUIRES_DEVELOPMENT_BUILD') return 'Thông báo đẩy cần development build và không hoạt động trong Expo Go.';
  if (code === 'PUSH_NATIVE_MODULE_MISSING') return 'Bản development hiện tại chưa có module thông báo. Hãy rebuild ứng dụng rồi thử lại.';
  if (code === 'PUSH_PERMISSION_DENIED') return 'Bạn chưa cấp quyền thông báo. Hãy bật quyền trong cài đặt thiết bị.';
  if (code === 'EXPO_PROJECT_ID_MISSING') return 'Thiếu cấu hình dự án Expo cho thông báo đẩy.';
  if (caught instanceof ApiClientError) return caught.message;
  return 'Không thể đồng bộ lịch nhắc. Hãy thử lại.';
}

const styles = StyleSheet.create({
  content: { padding: spacing.page, paddingBottom: 40, gap: spacing.md },
  intro: { color: colors.muted, fontFamily: fonts.regular, fontSize: type.body, lineHeight: 23, marginBottom: spacing.xs },
  error: { backgroundColor: colors.dangerSoft, borderColor: colors.dangerLine, borderRadius: radius.sm, borderWidth: 1, color: colors.danger, fontFamily: fonts.medium, fontSize: type.label, padding: spacing.sm },
  card: { backgroundColor: colors.surfaceMuted, borderColor: colors.line, borderWidth: 1, borderRadius: radius.card, padding: spacing.md, gap: spacing.md },
  groupTitle: { color: colors.inkSoft, fontFamily: fonts.semibold, fontSize: type.label, marginBottom: spacing.xs, marginTop: spacing.sm },
  row: { flexDirection: 'row', alignItems: 'center', gap: spacing.md },
  flex: { flex: 1 },
  title: { color: colors.ink, fontFamily: fonts.semibold, fontSize: type.cardTitle },
  body: { color: colors.muted, fontFamily: fonts.regular, fontSize: type.label, lineHeight: 20, marginTop: spacing.xxs },
  label: { color: colors.inkSoft, fontFamily: fonts.semibold, fontSize: type.label },
  hint: { color: colors.muted, fontFamily: fonts.regular, fontSize: type.caption, lineHeight: 18, marginTop: spacing.xxs },
  adaptiveSection: { borderTopColor: colors.line, borderTopWidth: StyleSheet.hairlineWidth, gap: spacing.xs, paddingTop: spacing.md },
  wakeSetup: { gap: spacing.xs },
  link: { color: colors.brandDark, fontFamily: fonts.semibold, fontSize: type.caption },
  timeRow: { alignItems: 'center', flexDirection: 'row', gap: spacing.sm },
  timeInput: { backgroundColor: colors.surface, borderColor: colors.lineStrong, borderRadius: radius.sm, borderWidth: 1, color: colors.ink, fontFamily: fonts.medium, fontSize: type.body, minHeight: 44, paddingHorizontal: spacing.md, width: 104 },
  timeHint: { color: colors.muted, fontFamily: fonts.regular, fontSize: type.label },
  disabled: { opacity: 0.45 },
});
