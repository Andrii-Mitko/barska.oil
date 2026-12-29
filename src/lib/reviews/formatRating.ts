const pluralRules = new Intl.PluralRules("uk");

const COUNT_WORDS: Partial<Record<Intl.LDMLPluralRule, string>> = {
  one: "оцінка",
  few: "оцінки",
};

/** 4.76 → «4,8». «5,0» — лише коли всі оцінки справді п'ятірки */
export function formatRating(average: number): string {
  const rounded = Math.round(average * 10) / 10;
  const honest = rounded === 5 && average < 5 ? 4.9 : rounded;

  return honest.toFixed(1).replace(".", ",");
}

export function formatRatingCount(count: number): string {
  return `${count} ${COUNT_WORDS[pluralRules.select(count)] ?? "оцінок"}`;
}
