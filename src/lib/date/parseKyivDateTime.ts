const kyivParts = new Intl.DateTimeFormat("en-GB", {
  timeZone: "Europe/Kyiv",
  hourCycle: "h23",
  year: "numeric",
  month: "2-digit",
  day: "2-digit",
  hour: "2-digit",
  minute: "2-digit",
  second: "2-digit",
});

function getKyivOffsetMs(time: number): number {
  const parts = Object.fromEntries(
    kyivParts.formatToParts(time).map(({ type, value }) => [type, value]),
  );
  const local = Date.parse(
    `${parts.year}-${parts.month}-${parts.day}T${parts.hour}:${parts.minute}:${parts.second}Z`,
  );

  return local - time;
}

/** «2026-12-28T17:42:40» без поясу — це час за Києвом. null — не дата */
export function parseKyivDateTime(value: string): Date | null {
  const asUtc = Date.parse(`${value}Z`);
  if (Number.isNaN(asUtc)) return null;

  return new Date(asUtc - getKyivOffsetMs(asUtc));
}
