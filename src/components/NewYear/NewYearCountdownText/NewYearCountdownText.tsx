"use client";

import { useCurrentMinute } from "@/hooks/useCurrentMinute";
import { formatCountdown, getNewYearCountdown } from "@/lib/newYearCountdown";

interface NewYearCountdownTextProps {
  // Текст до появи відліку та після свята
  fallback: string;
}

export default function NewYearCountdownText({
  fallback,
}: NewYearCountdownTextProps) {
  const minute = useCurrentMinute();
  const countdown = minute === null ? null : getNewYearCountdown(minute);

  return countdown ? `До Нового року ${formatCountdown(countdown)}!` : fallback;
}
