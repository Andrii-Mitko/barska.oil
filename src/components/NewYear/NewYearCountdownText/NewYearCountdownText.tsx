"use client";

import { useCurrentSecond } from "@/hooks/useCurrentSecond";
import { formatCountdown, getNewYearCountdown } from "@/lib/newYearCountdown";

interface NewYearCountdownTextProps {
  // Текст до появи відліку та після свята
  fallback: string;
}

export default function NewYearCountdownText({
  fallback,
}: NewYearCountdownTextProps) {
  const second = useCurrentSecond();
  const countdown = second === null ? null : getNewYearCountdown(second);

  return countdown
    ? `До Нового року: ${formatCountdown(countdown)}.`
    : fallback;
}
