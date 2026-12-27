"use client";

import { useEffect, useSyncExternalStore } from "react";
import { GoogleAnalytics } from "@next/third-parties/google";
import {
  isAnalyticsOff,
  subscribeToAnalyticsChoice,
} from "@/lib/analytics/analyticsChoice";

interface SiteGoogleAnalyticsProps {
  gaId: string;
}

// Google Analytics працює, доки відвідувач не вимкнув його на сторінці /privacy
export default function SiteGoogleAnalytics({
  gaId,
}: SiteGoogleAnalyticsProps) {
  const isOff = useSyncExternalStore(
    subscribeToAnalyticsChoice,
    isAnalyticsOff,
    // На сервері вибір невідомий, тому скрипт додаємо вже в браузері
    () => true,
  );

  useEffect(() => {
    // Офіційний вимикач Google: діє, навіть якщо скрипт уже завантажено
    Object.assign(window, { [`ga-disable-${gaId}`]: isOff });
  }, [gaId, isOff]);

  return isOff ? null : <GoogleAnalytics gaId={gaId} />;
}
