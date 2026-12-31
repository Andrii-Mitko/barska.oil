// 1000 → "1 л", 4500 → "4.5 л"
export function formatVolume(volumeMl: number): string {
  const liters = volumeMl / 1000;
  return `${Number.isInteger(liters) ? liters : liters.toFixed(1)} л`;
}
