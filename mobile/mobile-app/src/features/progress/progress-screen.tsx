import { useLocalSearchParams, useRouter } from 'expo-router';
import { useCallback, useEffect, useRef, useState } from 'react';
import { RefreshControl, ScrollView } from 'react-native';
import { AppScreen } from '@/components/app-screen';
import { useAuth } from '@/features/auth/auth-context';
import { NotificationBell } from '@/features/notifications/notification-bell';
import { colors } from '@/theme/tokens';
import { ProgressOverview } from './progress-overview';
import { progressService, type ProgressData } from './progress.service';

export function ProgressScreen() {
  const { session } = useAuth();
  const router = useRouter();
  const { date } = useLocalSearchParams<{ date?: string }>();
  const [data, setData] = useState<ProgressData | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(false);
  const requestId = useRef(0);
  const load = useCallback(async () => {
    const id = ++requestId.current;
    if (!session?.accessToken) { setLoading(false); return; }
    setLoading(true);
    setError(false);
    try {
      const next = await progressService.get(session.accessToken);
      if (id === requestId.current) setData(next);
    } catch {
      if (id === requestId.current) setError(true);
    } finally {
      if (id === requestId.current) setLoading(false);
    }
  }, [session?.accessToken]);
  useEffect(() => {
    setData(null);
    void load();
    return () => { requestId.current += 1; };
  }, [load]);

  return <AppScreen>
    <ScrollView showsVerticalScrollIndicator={false} refreshControl={<RefreshControl refreshing={loading && data !== null} onRefresh={() => void load()} tintColor={colors.brand} />}>
      <ProgressOverview data={data} loading={loading} error={error} selectedDate={date} headerAction={<NotificationBell />} onRetry={() => void load()}
        onViewJournal={() => router.push({ pathname: '/journal-history', params: { returnTo: '/(tabs)/progress' } })}
        onViewHealth={() => router.push('/(tabs)/health-connect')}
        onViewPlans={() => router.push('/(tabs)/assessments')} />
    </ScrollView>
  </AppScreen>;
}
