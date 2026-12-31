export interface CatalogMenuLink {
  href: string;
  label: string;
}

export interface CatalogMenuGroup extends CatalogMenuLink {
  products: CatalogMenuLink[];
}

export interface CatalogMenuSection extends CatalogMenuLink {
  icon: string;
  // Порожній список — розділ відкривається одразу, без підпунктів
  groups: CatalogMenuGroup[];
}
