export function getTrackingUrl(ttn: string): string {
  return `https://novaposhta.ua/tracking/${encodeURIComponent(ttn)}`;
}
