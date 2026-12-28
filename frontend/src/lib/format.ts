const WEEKDAYS = ["CN", "T2", "T3", "T4", "T5", "T6", "T7"];
const WEEKDAYS_LONG = ["Chủ nhật", "Thứ hai", "Thứ ba", "Thứ tư", "Thứ năm", "Thứ sáu", "Thứ bảy"];

export const vnd = (n: number) => `${n.toLocaleString("vi-VN")}₫`;

const parse = (iso: string) => new Date(`${iso}T00:00:00Z`);

export function addDays(iso: string, days: number) {
  return new Date(parse(iso).getTime() + days * 86_400_000).toISOString().slice(0, 10);
}

export function todayVN() {
  return new Date(Date.now() + 7 * 3_600_000).toISOString().slice(0, 10);
}

export function weekday(iso: string, long = false) {
  const d = parse(iso).getUTCDay();
  return long ? WEEKDAYS_LONG[d] : WEEKDAYS[d];
}

export function dayMonth(iso: string) {
  const [, m, d] = iso.split("-");
  return `${d}/${m}`;
}

export function fullDate(iso: string) {
  const [y, m, d] = iso.split("-");
  return `${weekday(iso, true)}, ${d}/${m}/${y}`;
}

export function nightsBetween(a: string, b: string) {
  return Math.round((parse(b).getTime() - parse(a).getTime()) / 86_400_000);
}

export const STATUS_LABEL = {
  pending: "Chờ xác nhận",
  confirmed: "Đã xác nhận",
  completed: "Hoàn thành",
  cancelled: "Đã hủy",
} as const;

export const EXPENSE_CATEGORY_LABELS = {
  MARKET: "Tiền đi chợ",
  SERVICE_STAFF: "Công phục vụ",
  KITCHEN_HELPER: "Phụ bếp",
  LAUNDRY: "Giặt là",
  CLEANING: "Dọn phòng",
  ELECTRICITY_WATER: "Điện / Nước",
  REPAIR: "Sửa chữa / Bảo trì",
  OTHER: "Chi phí khác",
} as const;

/** Trích số tiền (VNĐ) từ input text (VD: "150.000" hoặc "150000" → 150000). */
export function parseVndInput(raw: string): number {
  const digits = raw.replace(/[^\d]/g, "");
  return digits ? Number(digits) : 0;
}

/** Định dạng lại input text tiền tệ theo dấu chấm hàng nghìn. */
export function formatVndInput(raw: string): string {
  const digits = raw.replace(/[^\d]/g, "");
  return digits ? Number(digits).toLocaleString("vi-VN") : "";
}
