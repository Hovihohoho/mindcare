/* Hallmark · pre-emit critique: P5 H4 E5 S4 R5 V4 */
import Ionicons from '@expo/vector-icons/Ionicons';
import { Redirect, Tabs } from 'expo-router';
import { Platform, StyleSheet } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { colors, fonts, type } from '@/theme/tokens';
import { useAuth } from '@/features/auth/auth-context';
import { SessionLoader } from '@/features/auth/session-loader';

const icons = {
  journal: ['home-outline', 'home'] as const,
  progress: ['pulse-outline', 'pulse'] as const,
  assessments: ['book-outline', 'book'] as const,
  ai: ['chatbubble-ellipses-outline', 'chatbubble-ellipses'] as const,
  settings: ['person-circle-outline', 'person-circle'] as const,
};

const visibleTabs = {
  journal: 'Hôm nay',
  progress: 'Tiến triển',
  assessments: 'Tự chăm sóc',
  ai: 'Trò chuyện',
  settings: 'Của tôi',
} as const;

export default function TabsLayout() {
  const { status } = useAuth();
  const insets = useSafeAreaInsets();
  if (status === 'loading') return <SessionLoader />;
  if (status === 'unauthenticated') return <Redirect href="/(auth)/login" />;

  return (
    <Tabs
      initialRouteName="journal"
      screenOptions={{
        headerShown: false,
        tabBarActiveTintColor: colors.brand,
        tabBarInactiveTintColor: colors.tertiary,
        tabBarHideOnKeyboard: true,
        sceneStyle: { paddingBottom: 80 + insets.bottom },
        tabBarStyle: {
          backgroundColor: colors.surface,
          borderColor: colors.line,
          borderRadius: 18,
          borderWidth: StyleSheet.hairlineWidth,
          bottom: Math.max(insets.bottom, 12) + 8,
          elevation: 10,
          height: 60,
          left: 28,
          paddingTop: 4,
          position: 'absolute',
          right: 28,
          shadowColor: colors.ink,
          shadowOffset: { width: 0, height: 6 },
          shadowOpacity: Platform.OS === 'ios' ? 0.16 : 0.12,
          shadowRadius: 14,
        },
        tabBarItemStyle: { minHeight: 48, paddingBottom: 2, paddingTop: 1 },
        tabBarLabelStyle: { fontFamily: fonts.semibold, fontSize: type.tab, lineHeight: 15 },
      }}
    >
      {Object.entries(visibleTabs).map(([name, title]) => (
        <Tabs.Screen
          key={name}
          name={name}
          options={{
            title,
            tabBarAccessibilityLabel: title,
            tabBarIcon: ({ color, focused, size }) => (
              <Ionicons color={color} name={icons[name as keyof typeof icons][focused ? 1 : 0]} size={Math.min(size, 23)} />
            ),
          }}
        />
      ))}
      <Tabs.Screen name="journal-history" options={{ href: null }} />
      <Tabs.Screen name="health-connect" options={{ href: null }} />
      <Tabs.Screen name="data-rights" options={{ href: null }} />
      <Tabs.Screen name="reminders" options={{ href: null }} />
    </Tabs>
  );
}
