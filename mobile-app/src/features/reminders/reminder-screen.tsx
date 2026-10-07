import { useCallback, useEffect, useState } from 'react';
import { useRouter } from 'expo-router';
import { Pressable, ScrollView, StyleSheet, Switch, Text, View } from 'react-native';

import { AppScreen } from '@/components/app-screen';
import { ScreenHeader } from '@/components/screen-header';
import { useAuth } from '@/features/auth/auth-context';
import { ensurePushRegistered } from '@/features/notifications/push-registration';
import { colors, fonts, radius, spacing, type } from '@/theme/tokens';
import { reminderService, type Reminder } from './reminder.service';

const labels = {
  DAILY_CHECK_IN: ['Check-in cảm xúc', 'Một lời nhắc nhẹ để ghi nhận cảm xúc trong ngày.'],
  SELF_CARE: ['Tự chăm sóc', 'Nhắc bạn dành thời gian cho kế hoạch của mình.'],
} as const;
const times = ['08:00', '12:00', '20:00'];

export function ReminderScreen() {
  const router = useRouter();
  const { session } = useAuth();
  const [items, setItems] = useState<Reminder[]>([]);
  const [error, setError] = useState('');

  const load = useCallback(async () => {
    if (!session?.accessToken) return;
    try {
      setItems(await reminderService.list(session.accessToken));
      setError('');
    } catch {
      setError('Không thể đồng bộ lịch nhắc. Hãy thử lại.');
    }
  }, [session?.accessToken]);

  useEffect(() => { void load(); }, [load]);

  async function save(item: Reminder) {
    if (!session?.accessToken) return;
    setItems((values) => values.map((value) => value.id === item.id ? item : value));
    try {
      if (item.enabled) await ensurePushRegistered(session.accessToken);
      await reminderService.update(session.accessToken, item);
      setError('');
    } catch (caught) {
      setError(pushErrorMessage(caught));
      void load();
    }
  }

  return (
    <AppScreen>
      <ScreenHeader onBack={() => router.back()} title="Nhắc nhở" />
      <ScrollView contentContainerStyle={styles.content}>
        <Text style={styles.intro}>Bạn quyết định khi nào MindCare được nhắc. Có thể tắt bất kỳ lúc nào.</Text>
        {error ? <Text style={styles.error}>{error}</Text> : null}
        {items.map((item) => (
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
                  <Pressable onPress={() => router.push('/(tabs)/health-connect')}>
                    <Text style={styles.link}>Kiểm tra quyền Giấc ngủ và Đồng bộ nền</Text>
                  </Pressable>
                ) : null}
              </View>
            ) : null}

            <Text style={styles.label}>{item.adaptiveWakeEnabled ? 'Giờ dự phòng' : 'Thời điểm'}</Text>
            <View style={styles.times}>
              {times.map((time) => (
                <Pressable
                  disabled={!item.enabled}
                  onPress={() => void save({ ...item, localTime: time })}
                  key={time}
                  style={[styles.time, item.localTime.startsWith(time) && styles.timeActive, !item.enabled && styles.disabled]}
                >
                  <Text style={[styles.timeText, item.localTime.startsWith(time) && styles.timeTextActive]}>{time}</Text>
                </Pressable>
              ))}
            </View>
          </View>
        ))}
      </ScrollView>
    </AppScreen>
  );
}

function pushErrorMessage(caught: unknown) {
  const code = caught instanceof Error ? caught.message : '';
  if (code === 'PUSH_REQUIRES_DEVELOPMENT_BUILD') return 'Thông báo đẩy cần development build và không hoạt động trong Expo Go.';
  if (code === 'PUSH_NATIVE_MODULE_MISSING') return 'Bản development hiện tại chưa có module thông báo. Hãy rebuild ứng dụng rồi thử lại.';
  if (code === 'PUSH_PERMISSION_DENIED') return 'Bạn chưa cấp quyền thông báo. Hãy bật quyền trong cài đặt thiết bị.';
  return 'Không thể đồng bộ lịch nhắc. Hãy thử lại.';
}

const styles = StyleSheet.create({
  content: { padding: spacing.page, paddingBottom: 40, gap: spacing.md },
  intro: { color: colors.muted, fontFamily: fonts.regular, fontSize: type.body, lineHeight: 23, marginBottom: spacing.xs },
  error: { backgroundColor: colors.dangerSoft, borderColor: colors.dangerLine, borderRadius: radius.sm, borderWidth: 1, color: colors.danger, fontFamily: fonts.medium, fontSize: type.label, padding: spacing.sm },
  card: { backgroundColor: colors.surfaceMuted, borderColor: colors.line, borderWidth: 1, borderRadius: radius.card, padding: spacing.md, gap: spacing.md },
  row: { flexDirection: 'row', alignItems: 'center', gap: spacing.md },
  flex: { flex: 1 },
  title: { color: colors.ink, fontFamily: fonts.semibold, fontSize: type.cardTitle },
  body: { color: colors.muted, fontFamily: fonts.regular, fontSize: type.label, lineHeight: 20, marginTop: spacing.xxs },
  label: { color: colors.inkSoft, fontFamily: fonts.semibold, fontSize: type.label },
  hint: { color: colors.muted, fontFamily: fonts.regular, fontSize: type.caption, lineHeight: 18, marginTop: spacing.xxs },
  adaptiveSection: { borderTopColor: colors.line, borderTopWidth: StyleSheet.hairlineWidth, gap: spacing.xs, paddingTop: spacing.md },
  link: { color: colors.brandDark, fontFamily: fonts.semibold, fontSize: type.caption },
  times: { flexDirection: 'row', gap: spacing.xs },
  time: { backgroundColor: colors.surface, borderColor: colors.line, borderWidth: 1, borderRadius: radius.sm, minHeight: 44, justifyContent: 'center', paddingHorizontal: spacing.md },
  timeActive: { backgroundColor: colors.brand, borderColor: colors.brand },
  disabled: { opacity: 0.45 },
  timeText: { color: colors.inkSoft, fontFamily: fonts.medium, fontSize: type.label },
  timeTextActive: { color: colors.accentInk },
});
