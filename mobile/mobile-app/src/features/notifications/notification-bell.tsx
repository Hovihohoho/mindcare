import Ionicons from '@expo/vector-icons/Ionicons';
import { router, usePathname } from 'expo-router';
import { useCallback, useEffect, useState } from 'react';
import { Alert, Modal, Pressable, ScrollView, StyleSheet, Text, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { useAuth } from '@/features/auth/auth-context';
import { notificationDestination } from './notification-navigation';
import { useNotifications } from './notification-context';
import { notificationService, type NotificationItem } from '@/services/notifications/notification.service';
import { colors, fonts, radius, shadows, spacing, type } from '@/theme/tokens';

export function NotificationBell() {
  const { session } = useAuth();
  const pathname = usePathname();
  const token = session?.accessToken;
  const insets = useSafeAreaInsets();
  const { unreadCount, setCount } = useNotifications();
  const [visible, setVisible] = useState(false);
  const [items, setItems] = useState<NotificationItem[]>([]);
  const [loading, setLoading] = useState(false);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');

  const load = useCallback(async () => {
    if (!token) return;
    setLoading(true);
    setError('');
    try {
      const page = await notificationService.getNotifications(token, 0, 5);
      setItems(page.items);
      setCount(page.unreadCount);
    } catch (cause) {
      setError(cause instanceof Error ? cause.message : 'Không thể tải thông báo.');
    } finally {
      setLoading(false);
    }
  }, [setCount, token]);

  useEffect(() => {
    if (visible) void load();
  }, [load, visible]);

  async function openItem(item: NotificationItem) {
    if (!token || busy) return;
    setBusy(true);
    try {
      if (!item.readAt) {
        await notificationService.markNotificationRead(token, item.id);
        setItems((current) => current.map((entry) => entry.id === item.id ? { ...entry, readAt: new Date().toISOString() } : entry));
        setCount(Math.max(0, (unreadCount ?? 0) - 1));
      }
      const destination = notificationDestination(item.actionUrl);
      setVisible(false);
      if (item.actionUrl === '/health-connect') router.navigate({ pathname: '/health-connect', params: { returnTo: pathname } });
      else if (destination) router.navigate(destination);
      else Alert.alert(item.title, item.message);
    } catch (cause) {
      setError(cause instanceof Error ? cause.message : 'Không thể mở thông báo.');
    } finally {
      setBusy(false);
    }
  }

  async function markAllRead() {
    if (!token || busy || !unreadCount) return;
    setBusy(true);
    setError('');
    try {
      await notificationService.markAllNotificationsRead(token);
      const readAt = new Date().toISOString();
      setItems((current) => current.map((item) => ({ ...item, readAt: item.readAt ?? readAt })));
      setCount(0);
    } catch (cause) {
      setError(cause instanceof Error ? cause.message : 'Không thể cập nhật thông báo.');
    } finally {
      setBusy(false);
    }
  }

  return (
    <>
      <Pressable
        accessibilityLabel={unreadCount ? `Thông báo, ${unreadCount} chưa đọc` : 'Thông báo'}
        accessibilityRole="button"
        accessibilityState={{ expanded: visible }}
        hitSlop={6}
        onPress={() => setVisible(true)}
        style={({ pressed }) => [styles.bell, pressed && styles.pressed]}
      >
        <Ionicons color={colors.ink} name="notifications-outline" size={22} />
        {!!unreadCount && <View style={styles.badge}><Text style={styles.badgeText}>{unreadCount > 99 ? '99+' : unreadCount}</Text></View>}
      </Pressable>
      <Modal animationType="fade" onRequestClose={() => setVisible(false)} presentationStyle="overFullScreen" transparent visible={visible}>
        <View style={styles.modalRoot}>
          <Pressable accessibilityLabel="Đóng thông báo" onPress={() => setVisible(false)} style={styles.backdrop} />
          <View style={[styles.popup, { marginTop: Math.max(insets.top, spacing.md) + spacing.sm }]}>
            <View style={styles.header}>
              <Text accessibilityRole="header" style={styles.heading}>Thông báo</Text>
              <View style={styles.headerActions}>
                {!!unreadCount && <Pressable accessibilityRole="button" disabled={busy} onPress={() => void markAllRead()}><Text style={styles.markAll}>{busy ? 'Đang cập nhật…' : 'Đọc hết'}</Text></Pressable>}
                <Pressable accessibilityLabel="Đóng" hitSlop={8} onPress={() => setVisible(false)} style={styles.closeButton}><Ionicons color={colors.inkSoft} name="close" size={22} /></Pressable>
              </View>
            </View>
            {error ? <View style={styles.feedback}><Text style={styles.feedbackText}>{error}</Text><Pressable accessibilityRole="button" disabled={loading} onPress={() => void load()}><Text style={styles.markAll}>Thử lại</Text></Pressable></View> : null}
            {loading && items.length === 0 ? <Text style={styles.status}>Đang tải thông báo…</Text> : null}
            {!loading && !error && items.length === 0 ? <Text style={styles.status}>Chưa có thông báo mới.</Text> : null}
            <ScrollView keyboardShouldPersistTaps="handled">
              {items.map((item) => (
                <Pressable accessibilityLabel={`${item.readAt ? 'Đã đọc' : 'Chưa đọc'}: ${item.title}`} accessibilityRole="button" disabled={busy} key={item.id} onPress={() => void openItem(item)} style={({ pressed }) => [styles.item, !item.readAt && styles.unreadItem, pressed && styles.pressed]}>
                  <View style={styles.itemHeader}><Text numberOfLines={1} style={styles.itemTitle}>{item.title}</Text>{!item.readAt && <View style={styles.unreadDot} />}</View>
                  <Text numberOfLines={2} style={styles.message}>{item.message}</Text>
                  <Text style={styles.date}>{new Date(item.createdAt).toLocaleString('vi-VN')}</Text>
                </Pressable>
              ))}
            </ScrollView>
            <Pressable accessibilityRole="button" disabled={busy} onPress={() => { setVisible(false); router.push({ pathname: '/notifications', params: { returnTo: pathname } }); }} style={({ pressed }) => [styles.allButton, pressed && styles.pressed]}>
              <Text style={styles.allButtonText}>Xem tất cả thông báo</Text><Ionicons color={colors.brandDark} name="arrow-forward" size={17} />
            </Pressable>
          </View>
        </View>
      </Modal>
    </>
  );
}

const styles = StyleSheet.create({
  bell: { alignItems: 'center', borderColor: colors.line, borderRadius: radius.sm, borderWidth: StyleSheet.hairlineWidth, height: 44, justifyContent: 'center', width: 44 },
  badge: { alignItems: 'center', backgroundColor: colors.danger, borderColor: colors.canvas, borderRadius: radius.pill, borderWidth: 1.5, height: 18, justifyContent: 'center', minWidth: 18, paddingHorizontal: 3, position: 'absolute', right: -4, top: -4 },
  badgeText: { color: colors.accentInk, fontFamily: fonts.bold, fontSize: 9, lineHeight: 12 },
  pressed: { opacity: 0.75 },
  modalRoot: { flex: 1, paddingHorizontal: spacing.page },
  backdrop: { backgroundColor: colors.overlay, bottom: 0, left: 0, position: 'absolute', right: 0, top: 0 },
  popup: { alignSelf: 'flex-end', backgroundColor: colors.surface, borderColor: colors.line, borderRadius: radius.card, borderWidth: 1, maxHeight: '74%', overflow: 'hidden', width: '100%', maxWidth: 420, ...shadows.sheet },
  header: { alignItems: 'center', borderBottomColor: colors.line, borderBottomWidth: StyleSheet.hairlineWidth, flexDirection: 'row', justifyContent: 'space-between', minHeight: 56, paddingHorizontal: spacing.md },
  heading: { color: colors.ink, fontFamily: fonts.bold, fontSize: type.section },
  headerActions: { alignItems: 'center', flexDirection: 'row', gap: spacing.xs },
  markAll: { color: colors.brandDark, fontFamily: fonts.semibold, fontSize: type.caption },
  closeButton: { alignItems: 'center', height: 40, justifyContent: 'center', width: 36 },
  feedback: { alignItems: 'flex-start', backgroundColor: colors.dangerSoft, gap: spacing.xs, padding: spacing.md },
  feedbackText: { color: colors.danger, fontFamily: fonts.regular, fontSize: type.caption, lineHeight: 18 },
  status: { color: colors.muted, fontFamily: fonts.regular, fontSize: type.label, padding: spacing.lg, textAlign: 'center' },
  item: { borderBottomColor: colors.line, borderBottomWidth: StyleSheet.hairlineWidth, paddingHorizontal: spacing.md, paddingVertical: spacing.sm },
  unreadItem: { backgroundColor: colors.brandSoft },
  itemHeader: { alignItems: 'center', flexDirection: 'row', gap: spacing.xs },
  itemTitle: { color: colors.ink, flex: 1, fontFamily: fonts.semibold, fontSize: type.label },
  unreadDot: { backgroundColor: colors.brand, borderRadius: radius.pill, height: 8, width: 8 },
  message: { color: colors.inkSoft, fontFamily: fonts.regular, fontSize: type.caption, lineHeight: 18, marginTop: 3 },
  date: { color: colors.muted, fontFamily: fonts.regular, fontSize: 10, marginTop: spacing.xxs },
  allButton: { alignItems: 'center', flexDirection: 'row', gap: spacing.xs, justifyContent: 'center', minHeight: 48, paddingHorizontal: spacing.md },
  allButtonText: { color: colors.brandDark, fontFamily: fonts.semibold, fontSize: type.label },
});
