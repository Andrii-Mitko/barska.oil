const HOUR_MS = 60 * 60 * 1000;

// У грудні та січні в Києві завжди зимовий час: UTC+2
export const KYIV_WINTER_OFFSET_MS = 2 * HOUR_MS;

// Новорічне оформлення вмикається і вимикається саме, щороку опівночі за Києвом.
// Якщо міняєш ці дати, поміняй і розклад /api/cron/season у vercel.json.
const START_DAY = 5; // з 5 грудня
const END_DAY = 7; // 7 січня вже вимкнено

export interface KyivDate {
  year: number;
  month: number;
  day: number;
}

export function getKyivWinterDate(time: number): KyivDate {
  const date = new Date(time + KYIV_WINTER_OFFSET_MS);

  return {
    year: date.getUTCFullYear(),
    month: date.getUTCMonth() + 1,
    day: date.getUTCDate(),
  };
}

/** Чи час показувати сніг, гірлянду та святкові тексти */
export function isNewYearSeason(time: number = Date.now()): boolean {
  const { month, day } = getKyivWinterDate(time);

  return (month === 12 && day >= START_DAY) || (month === 1 && day < END_DAY);
}
