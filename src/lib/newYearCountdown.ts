const MINUTE_MS = 60 * 1000;
const HOUR = 60;
const DAY = 24 * HOUR;

// 1 січня в Києві завжди зимовий час: UTC+2
const KYIV_OFFSET = 2 * HOUR;
// Відлік показуємо лише в грудні, інакше після свята він почався б з 364 днів
const MAX_LEFT = 31 * DAY;

export interface NewYearCountdown {
  year: number;
  days: number;
  hours: number;
  minutes: number;
}

/** Номер поточної хвилини від початку епохи: міняється рівно раз на хвилину */
export function getCurrentMinute(): number {
  return Math.floor(Date.now() / MINUTE_MS);
}

/** null — до Нового року за Києвом ще більше місяця або він щойно настав */
export function getNewYearCountdown(minute: number): NewYearCountdown | null {
  const kyivNow = new Date((minute + KYIV_OFFSET) * MINUTE_MS);
  const year = kyivNow.getUTCFullYear() + 1;
  const left = Date.UTC(year, 0, 1) / MINUTE_MS - KYIV_OFFSET - minute;

  if (left > MAX_LEFT) return null;

  return {
    year,
    days: Math.floor(left / DAY),
    hours: Math.floor((left % DAY) / HOUR),
    minutes: left % HOUR,
  };
}

const pluralRules = new Intl.PluralRules("uk");

/** Слово у потрібній формі: 1 день, 2 дні, 5 днів */
function plural(count: number, one: string, few: string, many: string): string {
  const form = pluralRules.select(count);

  if (form === "one") return one;
  return form === "few" ? few : many;
}

export interface CountdownPart {
  value: number;
  unit: string;
}

export function getCountdownParts({
  days,
  hours,
  minutes,
}: NewYearCountdown): CountdownPart[] {
  return [
    { value: days, unit: plural(days, "день", "дні", "днів") },
    { value: hours, unit: plural(hours, "година", "години", "годин") },
    { value: minutes, unit: plural(minutes, "хвилина", "хвилини", "хвилин") },
  ];
}

/** «4 дні 7 годин 10 хвилин», без нулів на початку */
export function formatCountdown(countdown: NewYearCountdown): string {
  const parts = getCountdownParts(countdown);
  const firstFilled = parts.findIndex(({ value }) => value > 0);

  return parts
    .slice(firstFilled)
    .map(({ value, unit }) => `${value} ${unit}`)
    .join(" ");
}
