import { router, type Href } from 'expo-router';

const allowedReturnRoutes = new Set([
  '/(tabs)/journal',
  '/(tabs)/progress',
  '/(tabs)/assessments',
  '/(tabs)/ai',
  '/(tabs)/settings',
  '/(tabs)/reminders',
  '/(tabs)/health-connect',
  '/(tabs)/journal-history',
  '/journal-history',
  '/assessment-history',
  '/notifications',
  '/reminders',
  '/profile',
  '/sessions',
  '/change-password',
  '/data-rights',
  '/assessment-results',
]);

const groupedRouteByPathname: Record<string, string> = {
  '/journal': '/(tabs)/journal',
  '/progress': '/(tabs)/progress',
  '/assessments': '/(tabs)/assessments',
  '/ai': '/(tabs)/ai',
  '/settings': '/(tabs)/settings',
  '/reminders': '/(tabs)/reminders',
  '/health-connect': '/(tabs)/health-connect',
};

export function goBackOr(returnTo: string | string[] | undefined, fallback: Href) {
  const destination = Array.isArray(returnTo) ? returnTo[0] : returnTo;
  const isKnownDynamicRoute = destination !== undefined
    && (/^\/journal\/[a-zA-Z0-9-]+$/.test(destination)
      || /^\/assessment\/[a-zA-Z0-9-]+$/.test(destination)
      || /^\/assessment-results\/[a-zA-Z0-9-]+$/.test(destination));
  if (destination && (allowedReturnRoutes.has(destination) || isKnownDynamicRoute)) {
    router.replace(destination as Href);
    return;
  }
  const groupedDestination = destination ? groupedRouteByPathname[destination] : undefined;
  if (groupedDestination) {
    router.replace(groupedDestination as Href);
    return;
  }
  if (router.canGoBack()) router.back();
  else router.replace(fallback);
}
