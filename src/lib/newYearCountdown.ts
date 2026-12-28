import {
  getKyivWinterDate,
  isNewYearSeason,
  KYIV_WINTER_OFFSET_MS,
} from "@/lib/season";

const SECOND_MS = 1000;
const MINUTE = 60;
const HOUR = 60 * MINUTE;
const DAY = 24 * HOUR;

export interface NewYearCountdown {
  year: number;
  days: number;
  hours: number;
  minutes: number;
  seconds: number;
}

/** Номер поточної секунди від початку епохи */
export function getCurrentSecond(): number {
  return Math.floor(Date.now() / SECOND_MS);
}

/** Відлік до півночі за Києвом. null — ще не 5 грудня або Новий рік уже настав */
export function getNewYearCountdown(second: number): NewYearCountdown | null {
  const time = second * SECOND_MS;
  const today = getKyivWinterDate(time);

  if (!isNewYearSeason(time) || today.month !== 12) return null;

  const year = today.year + 1;
  const newYear = Date.UTC(year, 0, 1) - KYIV_WINTER_OFFSET_MS;
  const left = newYear / SECOND_MS - second;

  return {
    year,
    days: Math.floor(left / DAY),
    hours: Math.floor((left % DAY) / HOUR),
    minutes: Math.floor((left % HOUR) / MINUTE),
    seconds: left % MINUTE,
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
  seconds,
}: NewYearCountdown): CountdownPart[] {
  return [
    { value: days, unit: plural(days, "день", "дні", "днів") },
    { value: hours, unit: plural(hours, "година", "години", "годин") },
    { value: minutes, unit: plural(minutes, "хвилина", "хвилини", "хвилин") },
    { value: seconds, unit: plural(seconds, "секунда", "секунди", "секунд") },
  ];
}

/**
 * «3 дн 08 год 54 хв 12 с», без нулів на початку. Дві цифри в кожному числі,
 * щоб рядок не міняв ширину щосекунди.
 */
export function formatCountdown({
  days,
  hours,
  minutes,
  seconds,
}: NewYearCountdown): string {
  const parts = [
    { value: days, text: `${days} дн` },
    { value: hours, text: `${String(hours).padStart(2, "0")} год` },
    { value: minutes, text: `${String(minutes).padStart(2, "0")} хв` },
    { value: seconds, text: `${String(seconds).padStart(2, "0")} с` },
  ];
  const firstFilled = parts.findIndex(({ value }) => value > 0);

  return parts
    .slice(firstFilled)
    .map(({ text }) => text)
    .join(" ");
}
