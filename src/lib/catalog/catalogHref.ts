const FILTER_KEYS = new Map([
  ["/catalog", "category"],
  ["/feed", "for"],
]);

/** Адреса розділу для меню каталогу: без пошуку, сортування та інших фільтрів */
export function getCatalogHref(pathname: string, search: string): string {
  const key = FILTER_KEYS.get(pathname);
  const value = key && new URLSearchParams(search).get(key);

  return value ? `${pathname}?${key}=${value}` : pathname;
}
