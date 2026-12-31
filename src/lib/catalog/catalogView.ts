const CATALOG_VIEWS = ["grid", "large", "list"] as const;

export type CatalogView = (typeof CATALOG_VIEWS)[number];

// Cookie, а не localStorage: сервер одразу малює обраний вигляд, без стрибка
export const CATALOG_VIEW_COOKIE = "catalog_view";
const YEAR_SECONDS = 365 * 24 * 60 * 60;

export function parseCatalogView(value: string | undefined): CatalogView {
  return CATALOG_VIEWS.find((view) => view === value) ?? "grid";
}

export function saveCatalogView(view: CatalogView): void {
  document.cookie = `${CATALOG_VIEW_COOKIE}=${view}; path=/; max-age=${YEAR_SECONDS}; samesite=lax`;
}
