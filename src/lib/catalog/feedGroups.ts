export interface FeedGroup {
  slug: string;
  label: string;
  // Для кого корм, видно з назви товару: окремого поля в адмінці немає
  pattern: RegExp;
}

const FEED_GROUPS: FeedGroup[] = [
  {
    slug: "broilers",
    label: "Для бройлерів",
    pattern: /для\s+бройлер\S*/i,
  },
  {
    slug: "layers",
    label: "Для несучок",
    pattern: /для\s+несуч\S*/i,
  },
  {
    slug: "waterfowl",
    label: "Для качок та гусей",
    pattern: /для\s+(кач|гус)\S*(\s+(та|і|й)\s+(кач|гус)\S*)?/i,
  },
  {
    slug: "small-poultry",
    label: "Для дрібної птиці",
    pattern: /для\s+дрібно\S*\s+птиц\S*/i,
  },
];

const WEIGHT_AT_END = /\s*\d+([.,]\d+)?\s*кг\s*$/i;

export function findFeedGroup(slug: string | undefined): FeedGroup | undefined {
  return FEED_GROUPS.find((group) => group.slug === slug);
}

/** Розкладає комбікорм по групах. Групи без товарів не повертає */
export function groupFeeds<T extends { name: string }>(
  feeds: T[],
): { group: FeedGroup; feeds: T[] }[] {
  return FEED_GROUPS.map((group) => ({
    group,
    feeds: feeds.filter(({ name }) => group.pattern.test(name)),
  })).filter((entry) => entry.feeds.length > 0);
}

/** «Фініш для бройлерів 10 кг» у групі «Для бройлерів» — просто «Фініш 10 кг» */
export function getFeedShortName(
  { name, weightKg }: { name: string; weightKg: number },
  { pattern }: FeedGroup,
): string {
  const short = name
    .replace(pattern, "")
    .replace(WEIGHT_AT_END, "")
    .replace(/\s+/g, " ")
    .trim();

  return `${short.charAt(0).toUpperCase()}${short.slice(1)} ${weightKg} кг`.trim();
}
