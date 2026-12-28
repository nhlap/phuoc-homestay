import type { BookingStatus, DailyMenu, Database, RoomBooking, TableBooking } from "./types.ts";

const ACTIVE: BookingStatus[] = ["pending", "confirmed", "completed"];
const DAY_MS = 86_400_000;

export function isIsoDate(value: string): boolean {
  if (!/^\d{4}-\d{2}-\d{2}$/.test(value)) return false;
  const d = new Date(`${value}T00:00:00Z`);
  return !Number.isNaN(d.getTime()) && d.toISOString().slice(0, 10) === value;
}

/** Ngày hiện tại theo giờ Việt Nam, dạng YYYY-MM-DD. */
export function todayVN(now = new Date()): string {
  return new Date(now.getTime() + 7 * 3_600_000).toISOString().slice(0, 10);
}

export function addDays(date: string, days: number): string {
  return new Date(Date.parse(`${date}T00:00:00Z`) + days * DAY_MS).toISOString().slice(0, 10);
}

export function nightsBetween(checkIn: string, checkOut: string): number {
  return Math.round((Date.parse(`${checkOut}T00:00:00Z`) - Date.parse(`${checkIn}T00:00:00Z`)) / DAY_MS);
}

/** Hai khoảng [aIn, aOut) và [bIn, bOut) có giao nhau không (ngày trả phòng không tính là đêm ở). */
export function overlaps(aIn: string, aOut: string, bIn: string, bOut: string): boolean {
  return aIn < bOut && bIn < aOut;
}

export function isRoomAvailable(
  db: Pick<Database, "roomBookings">,
  roomId: string,
  checkIn: string,
  checkOut: string,
  ignoreId?: string,
): boolean {
  return !db.roomBookings.some(
    (b: RoomBooking) =>
      b.roomId === roomId &&
      b.id !== ignoreId &&
      ACTIVE.includes(b.status) &&
      overlaps(checkIn, checkOut, b.checkIn, b.checkOut),
  );
}

export function seatsTaken(db: Pick<Database, "tableBookings">, date: string, time: string): number {
  return db.tableBookings
    .filter((b: TableBooking) => b.date === date && b.time === time && ACTIVE.includes(b.status))
    .reduce((sum, b) => sum + b.guests, 0);
}

export function seatsLeft(
  db: Pick<Database, "tableBookings" | "settings">,
  date: string,
  time: string,
): number {
  return Math.max(0, db.settings.seatsPerSlot - seatsTaken(db, date, time));
}

export function isEvenDay(date: string): boolean {
  return Number(date.slice(8, 10)) % 2 === 0;
}

/** Lấy set menu áp dụng cho một ngày: ưu tiên menu ngoại lệ theo ngày, mặc định ngày chẵn Set 1 / ngày lẻ Set 2. */
export function resolveMenuForDate(db: Pick<Database, "menus" | "setMenus">, date: string): DailyMenu {
  const override = db.menus.find((m) => m.date === date);
  if (override) return override;
  const base = isEvenDay(date) ? db.setMenus.even : db.setMenus.odd;
  return { date, ...base };
}

export function bookingCode(prefix: "P" | "B", now = new Date()): string {
  const d = todayVN(now).slice(2).replaceAll("-", "");
  const rand = Math.random().toString(36).slice(2, 6).toUpperCase();
  return `${prefix}${d}-${rand}`;
}
