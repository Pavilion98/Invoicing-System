const BEIRUT = "Asia/Beirut";

export function beirutToday(now = new Date()): string {
  return new Intl.DateTimeFormat("en-CA", {
    timeZone: BEIRUT,
    year: "numeric",
    month: "2-digit",
    day: "2-digit",
  }).format(now);
}

export function addCalendarDays(isoDate: string, days: number): string {
  const [year, month, day] = isoDate.split("-").map(Number);
  const utc = new Date(Date.UTC(year, month - 1, day + days));
  return utc.toISOString().slice(0, 10);
}

export function dateOnly(value: Date): string {
  return value.toISOString().slice(0, 10);
}

export function parseDateOnly(value: string): Date {
  return new Date(`${value}T00:00:00.000Z`);
}

export function beirutNineAmUtc(isoDate: string): Date {
  const guess = new Date(`${isoDate}T06:00:00.000Z`);
  const parts = new Intl.DateTimeFormat("en-US", {
    timeZone: BEIRUT,
    hour: "2-digit",
    hourCycle: "h23",
    year: "numeric",
    month: "2-digit",
    day: "2-digit",
  }).formatToParts(guess);
  const hour = Number(parts.find((part) => part.type === "hour")?.value ?? "9");
  const offsetHours = hour - 6;
  return new Date(Date.UTC(
    Number(isoDate.slice(0, 4)),
    Number(isoDate.slice(5, 7)) - 1,
    Number(isoDate.slice(8, 10)),
    9 - offsetHours,
    0,
    0,
  ));
}

export function compareIsoDates(left: string, right: string): number {
  return left.localeCompare(right);
}
